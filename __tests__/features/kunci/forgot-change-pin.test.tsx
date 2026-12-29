/** Test layar Lupa PIN dan ganti PIN (F-03.6 sampai F-03.8) dengan service asli. */
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { useState } from 'react'
import { AppState, BackHandler, Pressable, Text, type AppStateStatus } from 'react-native'

import { ToastProvider } from '@/components/toast'
import { getDatabase } from '@/db/client'
import { transactions } from '@/db/schema'
import type { AppDatabase } from '@/db/types'
import { ChangePinScreen } from '@/features/kunci/change-pin-screen'
import { LockGate } from '@/features/kunci/lock-gate'
import { saveNewPin, verifyPin } from '@/services/auth'

const mockStore = new Map<string, string>()
const mockDeleteItem = jest.fn()
const mockAuthenticate = jest.fn()
let mockSaveGate: Promise<unknown> = Promise.resolve()

jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockStore.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => {
    await mockSaveGate
    mockStore.set(key, value)
  },
  deleteItemAsync: (key: string) => mockDeleteItem(key),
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
jest.mock('expo-local-authentication', () => ({
  authenticateAsync: () => mockAuthenticate(),
  hasHardwareAsync: async () => true,
  isEnrolledAsync: async () => true,
  getEnrolledLevelAsync: async () => 3,
  SecurityLevel: { NONE: 0, SECRET: 1, BIOMETRIC_WEAK: 2, BIOMETRIC_STRONG: 3 },
}))
jest.mock('@/db/client', () => ({ getDatabase: jest.fn() }))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))

// Render pertama tanpa cache transformasi bisa melewati batas bawaan 5 detik.
jest.setTimeout(15000)

const PIN = '482915'
const NEW_PIN = '135790'
const WRONG_PIN = '000000'

let sqlite: Database
let db: AppDatabase
let wallClock: number
let monotonicNow: number
let changeAppState: (state: AppStateStatus) => void
let view: Awaited<ReturnType<typeof render>>
let backListeners: (() => unknown)[]

/** Isi aplikasi tiruan dengan isian yang harus hilang setelah data dihapus. */
function FakeApp() {
  const [count, setCount] = useState(0)
  return (
    <Pressable accessibilityRole="button" onPress={() => setCount(count + 1)}>
      <Text>Saldo rahasia {count}</Text>
    </Pressable>
  )
}

/** Menekan tombol menurut labelnya; bila label kembar, milik dialog (dirender terakhir). */
async function press(name: string) {
  await fireEvent.press(screen.getAllByRole('button', { name }).at(-1)!)
  await act(async () => {})
}

/** Mengetik angka satu per satu. */
async function typePin(pin: string) {
  for (const digit of pin) await fireEvent.press(screen.getByRole('button', { name: digit }))
  await act(async () => {})
}

/** Menekan tombol Kembali HP seperti di luar Modal: pendengar terbaru lebih dulu. */
function pressHardwareBack() {
  backListeners.at(-1)?.()
}

/** Menekan tombol Kembali HP saat Modal kunci tampil. */
function requestCloseLock() {
  const modals = view.container.queryAll((node) => node.props.onRequestClose !== undefined)
  modals[0].props.onRequestClose()
}

/** Memasang gerbang dan menunggu PIN terbaca. */
async function openApp() {
  view = await render(
    <ToastProvider>
      <LockGate>
        <FakeApp />
      </LockGate>
    </ToastProvider>,
  )
  await act(async () => {})
}

/** Aplikasi ditaruh di belakang selama `ms`, lalu dibuka lagi. */
async function leaveFor(ms: number) {
  await act(async () => changeAppState('background'))
  wallClock += ms
  await act(async () => changeAppState('active'))
}

/** Lolos dua konfirmasi, dengan jeda wajar sebelum konfirmasi kedua. */
async function confirmErase() {
  await press('Hapus data')
  await press('Lanjut')
  monotonicNow += 1000
  await press('Hapus data')
}

const secret = () => screen.queryByText(/Saldo rahasia/)
const countTransactions = () => db.select().from(transactions).all().length

beforeEach(async () => {
  sqlite = new Database(':memory:')
  const connection = drizzle(sqlite)
  migrate(connection, { migrationsFolder: 'drizzle' })
  db = connection
  jest.mocked(getDatabase).mockReturnValue(db as ReturnType<typeof getDatabase>)
  db.insert(transactions)
    .values({ type: 'transfer', amount: 5000, occurredAt: 1, source: 'manual', createdAt: 1 })
    .run()

  mockStore.clear()
  mockDeleteItem.mockReset().mockImplementation(async (key: string) => {
    mockStore.delete(key)
  })
  mockAuthenticate.mockReset().mockResolvedValue({ success: false, error: 'user_cancel' })
  wallClock = 1_800_000_000_000
  monotonicNow = 1000
  jest.spyOn(Date, 'now').mockImplementation(() => wallClock)
  jest.spyOn(performance, 'now').mockImplementation(() => monotonicNow)
  jest.spyOn(console, 'warn').mockImplementation(() => {})
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    changeAppState = listener
    return { remove: jest.fn() }
  })
  backListeners = []
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, listener) => {
    const onBack = () => listener({} as never)
    backListeners.push(onBack)
    return { remove: () => void backListeners.splice(backListeners.indexOf(onBack), 1) }
  })
  await saveNewPin(db, PIN)
})

afterEach(() => {
  jest.restoreAllMocks()
  sqlite.close()
})

describe('lupa PIN tanpa biometrik (F-03.7)', () => {
  beforeEach(async () => {
    await openApp()
    await press('Lupa PIN?')
  })

  it('menampilkan penjelasan dan tidak menawarkan sidik jari', () => {
    expect(screen.getByText(/PIN tidak bisa dilihat/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Buka dengan sidik jari atau wajah' })).toBeNull()
  })

  it('kembali ke layar kunci', async () => {
    await press('Kembali')

    expect(screen.getByText('Masukkan PIN')).toBeTruthy()
  })

  it('tidak menghapus bila konfirmasi pertama atau kedua dibatalkan', async () => {
    await press('Hapus data')
    expect(screen.getByText('Semua transaksi dan foto di HP akan hilang.')).toBeTruthy()
    await press('Batal')
    await press('Hapus data')
    await press('Lanjut')
    expect(screen.getByText('Ini tidak bisa dibatalkan.')).toBeTruthy()
    await press('Batal')

    expect(countTransactions()).toBe(1)
    expect(mockDeleteItem).not.toHaveBeenCalled()
  })

  it('mengabaikan ketukan ganda yang menembus ke konfirmasi kedua', async () => {
    await press('Hapus data')
    await press('Lanjut')
    await press('Hapus data')

    expect(countTransactions()).toBe(1)
    expect(screen.getByText('Yakin hapus semua?')).toBeTruthy()
  })

  it('menghapus setelah dua konfirmasi lalu meminta PIN baru', async () => {
    await confirmErase()

    expect(countTransactions()).toBe(0)
    expect(screen.getByText('Buat PIN')).toBeTruthy()
    expect(secret()).toBeNull()
  })

  it('tidak mengaku gagal bila data sudah terhapus tetapi kunci belum bersih (P3-5)', async () => {
    mockDeleteItem.mockRejectedValueOnce(new Error('keystore'))

    await confirmErase()

    expect(countTransactions()).toBe(0)
    expect(screen.getByText(/Data sudah dihapus, tetapi kunci belum bersih/)).toBeTruthy()
    expect(secret()).toBeNull()
    await expect(verifyPin(PIN)).resolves.toEqual({ ok: true })

    await confirmErase()
    expect(screen.getByText('Buat PIN')).toBeTruthy()
  })

  it('menampilkan gagal hapus bila database tidak terhapus', async () => {
    sqlite.exec(
      "CREATE TRIGGER block_erase BEFORE DELETE ON transactions BEGIN SELECT RAISE(ABORT, 'x'); END",
    )

    await confirmErase()

    expect(screen.getByText('Data gagal dihapus. Coba lagi.')).toBeTruthy()
    expect(countTransactions()).toBe(1)
  })

  it('kembali ke layar PIN lewat tombol Kembali HP saat baru dibuka (P3-4)', async () => {
    await act(async () => pressHardwareBack())

    expect(screen.getByText('Masukkan PIN')).toBeTruthy()
  })
})

it('tombol Kembali HP di Lupa PIN saat terkunci ulang kembali ke PIN, bukan keluar (P3-4)', async () => {
  const exitApp = jest.spyOn(BackHandler, 'exitApp').mockImplementation(() => {})
  await openApp()
  await typePin(PIN)
  await leaveFor(60_000)
  await press('Lupa PIN?')

  await act(async () => requestCloseLock())

  expect(screen.getByText('Masukkan PIN')).toBeTruthy()
  expect(exitApp).not.toHaveBeenCalled()
  await act(async () => requestCloseLock())
  expect(exitApp).toHaveBeenCalledTimes(1)
})

it('melepas isian lama setelah data dihapus dari aplikasi yang sedang terkunci', async () => {
  await openApp()
  await typePin(PIN)
  await press('Saldo rahasia 0')
  await leaveFor(60_000)

  await press('Lupa PIN?')
  await confirmErase()
  await typePin(NEW_PIN)
  await typePin(NEW_PIN)

  expect(screen.getByText('Saldo rahasia 0')).toBeTruthy()
})

describe('lupa PIN dengan biometrik (F-03.6)', () => {
  beforeEach(async () => {
    mockStore.set('biometric_enabled', '1')
    await openApp()
    await press('Lupa PIN?')
  })

  it('membuat PIN baru tanpa kehilangan data', async () => {
    mockAuthenticate.mockResolvedValue({ success: true })

    await press('Buka dengan sidik jari atau wajah')
    await typePin(NEW_PIN)
    await typePin(NEW_PIN)

    expect(secret()).toBeTruthy()
    expect(countTransactions()).toBe(1)
    await expect(verifyPin(NEW_PIN)).resolves.toEqual({ ok: true })
  })

  it('tetap di Lupa PIN bila sidik jari ditolak', async () => {
    mockAuthenticate.mockResolvedValue({ success: false, error: 'authentication_failed' })

    await press('Buka dengan sidik jari atau wajah')

    expect(screen.getByText(/tidak dikenali/)).toBeTruthy()
    expect(screen.queryByText('Buat PIN')).toBeNull()
  })

  it('mengunci lagi bila ditinggal saat membuat PIN baru', async () => {
    mockAuthenticate.mockResolvedValue({ success: true })
    await press('Buka dengan sidik jari atau wajah')
    mockAuthenticate.mockResolvedValue({ success: false, error: 'user_cancel' })

    await leaveFor(60_000)

    expect(screen.getByText('Masukkan PIN')).toBeTruthy()
    expect(secret()).toBeNull()
  })
})

describe('ganti PIN (F-03.8)', () => {
  const onClose = jest.fn()

  beforeEach(async () => {
    onClose.mockClear()
    await render(
      <ToastProvider>
        <ChangePinScreen onClose={onClose} />
      </ToastProvider>,
    )
    await act(async () => {})
  })

  it('mengganti PIN setelah PIN lama benar', async () => {
    await typePin(PIN)
    await typePin(NEW_PIN)
    await typePin(NEW_PIN)

    expect(onClose).toHaveBeenCalledTimes(1)
    await expect(verifyPin(NEW_PIN)).resolves.toEqual({ ok: true })
  })

  it('tidak lanjut bila PIN lama salah, dan menahan setelah 5 kali', async () => {
    await typePin(WRONG_PIN)
    expect(screen.getByText('PIN salah')).toBeTruthy()
    for (let i = 0; i < 4; i += 1) await typePin(WRONG_PIN)

    expect(screen.getByText(/Salah 5 kali/)).toBeTruthy()
    expect(screen.queryByText('Buat PIN')).toBeNull()
  })

  it('mempertahankan PIN lama bila dibatalkan di tengah', async () => {
    await typePin(PIN)
    await typePin(NEW_PIN)
    await press('Kembali')

    expect(onClose).toHaveBeenCalled()
    await expect(verifyPin(PIN)).resolves.toEqual({ ok: true })
  })
})

describe('ganti PIN ditutup saat menyimpan (P3-3)', () => {
  const onClose = jest.fn()

  /** Mengisi sampai PIN baru sedang disimpan, tanpa menunggu selesai. */
  async function startSaving() {
    onClose.mockClear()
    view = await render(
      <ToastProvider>
        <ChangePinScreen onClose={onClose} />
      </ToastProvider>,
    )
    await act(async () => {})
    await typePin(PIN)
    await typePin(NEW_PIN)
    let release: () => void = () => {}
    mockSaveGate = new Promise<void>((resolve) => (release = resolve))
    const lastDigit = NEW_PIN.at(-1)!
    for (const digit of NEW_PIN.slice(0, -1)) {
      await fireEvent.press(screen.getByRole('button', { name: digit }))
    }
    // Bukan `fireEvent.press`: ia menunggu penyimpanan selesai, padahal sedang ditahan.
    const key = screen.getByRole('button', { name: lastDigit })
    await act(async () => {
      key.props.onClick({ nativeEvent: {} })
    })
    return async () => {
      release()
      await act(async () => {})
      mockSaveGate = Promise.resolve()
    }
  }

  it('menutup sekali saja bila "Kembali" diketuk sebelum selesai', async () => {
    const finishSaving = await startSaving()

    await press('Kembali')
    await finishSaving()

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('tidak menutup layar lain bila sudah dilepas sebelum selesai', async () => {
    const finishSaving = await startSaving()

    await view.unmount()
    await finishSaving()

    expect(onClose).not.toHaveBeenCalled()
  })
})
