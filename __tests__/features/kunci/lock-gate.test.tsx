/**
 * Test gerbang kunci dengan service PIN asli, SQLite memori, dan SecureStore tiruan.
 * "Aplikasi dibuka ulang" ditiru dengan memasang ulang gerbang di atas penyimpanan yang sama.
 */
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { useState } from 'react'
import { AppState, BackHandler, Pressable, Text, type AppStateStatus } from 'react-native'

import { ToastProvider } from '@/components/toast'
import { getDatabase } from '@/db/client'
import { settings } from '@/db/schema'
import type { AppDatabase } from '@/db/types'
import { LockGate } from '@/features/kunci/lock-gate'
import { saveNewPin, verifyPin } from '@/services/auth'

const mockStore = new Map<string, string>()
const mockGetItem = jest.fn()
const mockSetItem = jest.fn()

jest.mock('expo-secure-store', () => ({
  getItemAsync: (key: string) => mockGetItem(key),
  setItemAsync: (key: string, value: string) => mockSetItem(key, value),
}))
jest.mock('expo-crypto', () => {
  const nodeCrypto = jest.requireActual('node:crypto')
  return {
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    digestStringAsync: async (_algorithm: string, data: string) =>
      nodeCrypto.createHash('sha256').update(data).digest('hex'),
    getRandomBytesAsync: async (count: number) => new Uint8Array(nodeCrypto.randomBytes(count)),
  }
})
jest.mock('@/db/client', () => ({ getDatabase: jest.fn() }))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))

// Render pertama tanpa cache transformasi bisa melewati batas bawaan 5 detik.
jest.setTimeout(15000)

const PIN = '482915'
const WRONG_PIN = '000000'
const START = 1_800_000_000_000

let sqlite: Database
let db: AppDatabase
let wallClock: number
let changeAppState: (state: AppStateStatus) => void

/** Isi aplikasi tiruan dengan isian yang harus bertahan setelah terkunci. */
function FakeApp() {
  const [count, setCount] = useState(0)
  return (
    <Pressable accessibilityRole="button" onPress={() => setCount(count + 1)}>
      <Text>Saldo rahasia {count}</Text>
    </Pressable>
  )
}

/** Memasang gerbang seperti di layout akar, lalu menunggu pembacaan PIN selesai. */
async function openApp() {
  const view = await render(
    <ToastProvider>
      <LockGate>
        <FakeApp />
      </LockGate>
    </ToastProvider>,
  )
  await act(async () => {})
  return view
}

/** Mengetik angka satu per satu di tombol angka. */
async function typePin(pin: string) {
  for (const digit of pin) await fireEvent.press(screen.getByRole('button', { name: digit }))
  await act(async () => {})
}

/** Aplikasi ditaruh di belakang selama `ms`, lalu dibuka lagi. */
async function leaveFor(ms: number) {
  await act(async () => changeAppState('background'))
  wallClock += ms
  await act(async () => changeAppState('active'))
}

const secret = () => screen.queryByText(/Saldo rahasia/)
const marker = () => db.select().from(settings).all()

beforeEach(() => {
  sqlite = new Database(':memory:')
  const connection = drizzle(sqlite)
  migrate(connection, { migrationsFolder: 'drizzle' })
  db = connection
  jest.mocked(getDatabase).mockReturnValue(db as ReturnType<typeof getDatabase>)

  mockStore.clear()
  mockGetItem.mockReset().mockImplementation(async (key: string) => mockStore.get(key) ?? null)
  mockSetItem.mockReset().mockImplementation(async (key: string, value: string) => {
    mockStore.set(key, value)
  })
  wallClock = START
  jest.spyOn(Date, 'now').mockImplementation(() => wallClock)
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    changeAppState = listener
    return { remove: jest.fn() }
  })
})

afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
  sqlite.close()
})

describe('pertama kali (F-03.1)', () => {
  it('meminta PIN dua kali sebelum isi aplikasi dirender', async () => {
    await openApp()

    expect(screen.getByText('Buat PIN')).toBeTruthy()
    await typePin(PIN)
    expect(screen.getByText('Ulangi PIN')).toBeTruthy()
    expect(secret()).toBeNull()
    await typePin(PIN)

    expect(secret()).toBeTruthy()
    expect(screen.getByText('PIN disimpan')).toBeTruthy()
    expect(marker()).toEqual([{ key: 'pin_created', value: '1' }])
  })

  it('mengulang dari awal bila PIN ulangan berbeda', async () => {
    await openApp()

    await typePin(PIN)
    await typePin(WRONG_PIN)

    expect(screen.getByText('PIN tidak sama. Ulangi dari awal.')).toBeTruthy()
    expect(screen.getByText('Buat PIN')).toBeTruthy()
    expect(mockStore.size).toBe(0)
    expect(secret()).toBeNull()
  })

  it('tetap terkunci dan bisa diulang bila PIN gagal disimpan', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {})
    mockSetItem.mockRejectedValue(new Error('penuh'))
    await openApp()

    await typePin(PIN)
    await typePin(PIN)

    expect(screen.getByText('PIN gagal disimpan. Coba lagi.')).toBeTruthy()
    expect(secret()).toBeNull()
    expect(marker()).toEqual([])
    mockSetItem.mockImplementation(async (key: string, value: string) => {
      mockStore.set(key, value)
    })
    await typePin(PIN)
    await typePin(PIN)

    expect(secret()).toBeTruthy()
  })

  it('menghapus angka terakhir', async () => {
    await openApp()

    await typePin('12')
    await fireEvent.press(screen.getByRole('button', { name: 'Hapus angka' }))

    expect(screen.getByLabelText('1 dari 6 angka terisi')).toBeTruthy()
  })
})

describe('layar kunci (F-03.2, F-03.4)', () => {
  beforeEach(async () => {
    await saveNewPin(db, PIN)
  })

  it('tidak merender data saat dibuka dingin, juga setelah PIN salah', async () => {
    await openApp()

    expect(screen.getByText('Masukkan PIN')).toBeTruthy()
    await typePin(WRONG_PIN)

    expect(screen.getByText('PIN salah')).toBeTruthy()
    expect(secret()).toBeNull()
    await typePin(PIN)

    expect(secret()).toBeTruthy()
  })

  it('tidak terkunci bila ditinggal kurang dari 1 menit', async () => {
    await openApp()
    await typePin(PIN)

    await leaveFor(59_999)

    expect(screen.queryByText('Masukkan PIN')).toBeNull()
    expect(secret()).toBeTruthy()
  })

  it('menutupi isi selama di belakang', async () => {
    await openApp()
    await typePin(PIN)

    await act(async () => changeAppState('background'))

    expect(screen.queryByRole('button', { name: /Saldo rahasia/ })).toBeNull()
  })

  it('terkunci setelah 1 menit dan mempertahankan isian', async () => {
    await openApp()
    await typePin(PIN)
    await fireEvent.press(screen.getByText('Saldo rahasia 0'))

    await leaveFor(60_000)

    expect(screen.getByText('Masukkan PIN')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Saldo rahasia/ })).toBeNull()
    await typePin(PIN)

    expect(screen.getByRole('button', { name: 'Saldo rahasia 1' })).toBeTruthy()
    expect(screen.queryByText('Masukkan PIN')).toBeNull()
  })

  it('tombol kembali menaruh aplikasi di belakang tanpa membuka kunci', async () => {
    const exitApp = jest.spyOn(BackHandler, 'exitApp').mockImplementation(() => {})
    const view = await openApp()
    await typePin(PIN)
    await leaveFor(60_000)

    const modal = view.container.queryAll((node) => node.props.onRequestClose !== undefined)[0]
    await act(async () => modal.props.onRequestClose())

    expect(exitApp).toHaveBeenCalled()
    expect(screen.getByText('Masukkan PIN')).toBeTruthy()
  })

  it('menampilkan hitung mundur, mematikan tombol, lalu membuka lagi', async () => {
    jest.useFakeTimers({ doNotFake: ['Date', 'queueMicrotask', 'nextTick', 'setImmediate'] })
    await openApp()
    for (let i = 0; i < 5; i += 1) await typePin(WRONG_PIN)

    expect(screen.getByText('Salah 5 kali. Coba lagi dalam 30 detik.')).toBeTruthy()
    expect(screen.getByRole('button', { name: '1' })).toBeDisabled()
    await act(async () => jest.advanceTimersByTime(10_000))
    expect(screen.getByText('Salah 5 kali. Coba lagi dalam 20 detik.')).toBeTruthy()
    await act(async () => jest.advanceTimersByTime(20_000))

    expect(screen.queryByText(/Coba lagi dalam/)).toBeNull()
    await typePin(PIN)
    expect(secret()).toBeTruthy()
  })

  it('menampilkan hitung mundur lagi setelah aplikasi dibuka ulang', async () => {
    for (let i = 0; i < 5; i += 1) await verifyPin(WRONG_PIN)

    await openApp()

    expect(screen.getByText(/Salah 5 kali\. Coba lagi dalam \d+ detik\./)).toBeTruthy()
    expect(screen.getByRole('button', { name: '1' })).toBeDisabled()
  })

  it('tetap terkunci dan bisa dicoba lagi bila SecureStore gagal dibaca', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {})
    mockGetItem.mockRejectedValue(new Error('keystore'))
    await openApp()

    expect(screen.getByText('Data tidak bisa dibaca')).toBeTruthy()
    expect(secret()).toBeNull()
    mockGetItem.mockImplementation(async (key: string) => mockStore.get(key) ?? null)
    await fireEvent.press(screen.getByRole('button', { name: 'Coba lagi' }))
    await act(async () => {})

    expect(screen.getByText('Masukkan PIN')).toBeTruthy()
  })
})

describe('PIN pernah dibuat tetapi datanya hilang atau rusak', () => {
  beforeEach(async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {})
    await saveNewPin(db, PIN)
  })

  it.each([
    ['hilang', () => mockStore.clear()],
    ['rusak', () => mockStore.set('pin_hash', 'sampah')],
  ])('tidak terbuka dan tidak menghapus data bila PIN %s', async (_label, breakPin) => {
    db.insert(settings).values({ key: 'nickname', value: 'Dika' }).run()
    breakPin()

    await openApp()

    expect(screen.getByText('PIN tidak bisa dibaca')).toBeTruthy()
    expect(secret()).toBeNull()
    expect(marker()).toHaveLength(2)
    await fireEvent.press(screen.getByRole('button', { name: 'Buat PIN baru' }))
    await typePin('111222')
    await typePin('111222')

    expect(secret()).toBeTruthy()
  })

  it('pindah ke layar PIN hilang bila data hilang saat terkunci', async () => {
    await openApp()
    mockStore.clear()

    await typePin(PIN)

    expect(screen.getByText('PIN tidak bisa dibaca')).toBeTruthy()
    expect(secret()).toBeNull()
  })

  it('melengkapi penanda yang gagal ditulis saat PIN dibuat', async () => {
    db.delete(settings).run()

    await openApp()

    expect(marker()).toEqual([{ key: 'pin_created', value: '1' }])
  })
})
