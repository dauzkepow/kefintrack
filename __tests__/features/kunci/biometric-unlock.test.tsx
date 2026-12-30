/** Test biometrik di layar kunci, dengan gerbang dan service asli serta sensor tiruan. */
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { useState } from 'react'
import { AppState, Pressable, Text, type AppStateStatus } from 'react-native'

import { ToastProvider } from '@/components/toast'
import { LockGate } from '@/features/kunci/lock-gate'
import { setBiometricEnabled, setPin, verifyPin } from '@/services/auth'

const mockStore = new Map<string, string>()
const mockAuthenticate = jest.fn()
const mockIsEnrolled = jest.fn()

jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockStore.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => {
    mockStore.set(key, value)
  },
}))
jest.mock('expo-local-authentication', () => ({
  hasHardwareAsync: async () => true,
  isEnrolledAsync: () => mockIsEnrolled(),
  getEnrolledLevelAsync: async () => 3,
  SecurityLevel: { NONE: 0, SECRET: 1, BIOMETRIC_WEAK: 2, BIOMETRIC_STRONG: 3 },
  authenticateAsync: () => mockAuthenticate(),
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
// Penanda "PIN pernah dibuat" di database tidak relevan di sini.
jest.mock('@/db/client', () => ({
  getDatabase: () => ({
    insert: () => ({ values: () => ({ onConflictDoNothing: () => ({ run: () => {} }) }) }),
  }),
}))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))

// Render pertama tanpa cache transformasi bisa melewati batas bawaan 5 detik.
jest.setTimeout(15000)

const PIN = '482915'
const BUTTON = 'Buka dengan sidik jari atau wajah'
const CANCELLED = { success: false, error: 'user_cancel' }

let wallClock: number
let changeAppState: (state: AppStateStatus) => void

/** Isi aplikasi tiruan. */
function FakeApp() {
  const [count, setCount] = useState(0)
  return (
    <Pressable accessibilityRole="button" onPress={() => setCount(count + 1)}>
      <Text>Saldo rahasia {count}</Text>
    </Pressable>
  )
}

/** Memasang gerbang dan menunggu pembacaan selesai. */
async function openApp() {
  await render(
    <ToastProvider>
      <LockGate>
        <FakeApp />
      </LockGate>
    </ToastProvider>,
  )
  await act(async () => {})
}

/** Mengirim perubahan keadaan aplikasi. */
const sendState = (state: AppStateStatus) => act(async () => changeAppState(state))

/** Membuat dialog yang tetap terbuka sampai fungsi yang dikembalikan dipanggil. */
function holdPrompt() {
  let finish: (result: object) => void = () => {}
  mockAuthenticate.mockReturnValue(new Promise((resolve) => (finish = resolve)))
  return (result: object) => act(async () => finish(result))
}

const secret = () => screen.queryByText(/Saldo rahasia/)

beforeEach(async () => {
  mockStore.clear()
  mockIsEnrolled.mockReset().mockResolvedValue(true)
  mockAuthenticate.mockReset().mockResolvedValue({ success: true })
  wallClock = 1_800_000_000_000
  jest.spyOn(Date, 'now').mockImplementation(() => wallClock)
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    changeAppState = listener
    return { remove: jest.fn() }
  })
  await setPin(PIN)
  await setBiometricEnabled(true)
  mockAuthenticate.mockClear()
})

afterEach(() => {
  jest.restoreAllMocks()
})

it('menampilkan dialog otomatis dan membuka bila lolos', async () => {
  await openApp()

  expect(mockAuthenticate).toHaveBeenCalledTimes(1)
  expect(secret()).toBeTruthy()
})

it('tidak mengulang dialog setelah dibatalkan, juga setelah kembali ke depan', async () => {
  mockAuthenticate.mockResolvedValue(CANCELLED)
  await openApp()

  await sendState('background')
  await sendState('active')

  expect(mockAuthenticate).toHaveBeenCalledTimes(1)
  expect(screen.queryByText(/tidak dikenali/)).toBeNull()
  expect(secret()).toBeNull()
  mockAuthenticate.mockResolvedValue({ success: true })
  await fireEvent.press(screen.getByRole('button', { name: BUTTON }))
  await act(async () => {})

  expect(secret()).toBeTruthy()
})

it('menampilkan pesan bila gagal, dan PIN tetap bisa dipakai', async () => {
  mockAuthenticate.mockResolvedValue({ success: false, error: 'lockout' })
  await openApp()

  expect(screen.getByText('Sidik jari atau wajah tidak dikenali. Pakai PIN.')).toBeTruthy()
  for (const digit of PIN) await fireEvent.press(screen.getByRole('button', { name: digit }))
  await act(async () => {})

  expect(secret()).toBeTruthy()
})

it('tidak menawarkan biometrik bila pendaftaran di HP sudah dihapus', async () => {
  mockIsEnrolled.mockResolvedValue(false)

  await openApp()

  expect(screen.queryByRole('button', { name: BUTTON })).toBeNull()
  expect(mockAuthenticate).not.toHaveBeenCalled()
})

it('tidak menampilkan dialog dan mematikan tombol selama ditahan', async () => {
  for (let i = 0; i < 5; i += 1) await verifyPin('000000')

  await openApp()

  expect(mockAuthenticate).not.toHaveBeenCalled()
  expect(screen.getByRole('button', { name: BUTTON })).toBeDisabled()
  expect(secret()).toBeNull()
})

it('menampilkan dialog lagi saat terkunci ulang setelah 1 menit', async () => {
  await openApp()
  mockAuthenticate.mockResolvedValue(CANCELLED)

  await sendState('background')
  wallClock += 60_000
  await sendState('active')

  expect(mockAuthenticate).toHaveBeenCalledTimes(2)
  expect(screen.getByText('Masukkan PIN')).toBeTruthy()
})

it('tidak menganggap aplikasi ditinggal saat dialog menjedanya', async () => {
  const finish = holdPrompt()
  await openApp()

  await sendState('background')
  await sendState('active')
  await finish({ success: true })

  expect(mockAuthenticate).toHaveBeenCalledTimes(1)
  expect(secret()).toBeTruthy()
  expect(screen.queryByText('Masukkan PIN')).toBeNull()
})

it('tetap terkunci bila benar-benar ditinggal selagi dialog verifikasi terbuka', async () => {
  await openApp()
  const finish = holdPrompt()
  let enabling: Promise<unknown> = Promise.resolve()
  await act(async () => {
    enabling = setBiometricEnabled(true)
  })

  await sendState('background')
  await finish(CANCELLED)
  await act(async () => {
    await enabling
  })
  mockAuthenticate.mockResolvedValue(CANCELLED)
  wallClock += 60_000
  await sendState('active')

  expect(screen.getByText('Masukkan PIN')).toBeTruthy()
})

it('menutupi isi bila masih di belakang setelah dialog selesai (F3-04)', async () => {
  await openApp()
  const finish = holdPrompt()
  let enabling: Promise<unknown> = Promise.resolve()
  await act(async () => {
    enabling = setBiometricEnabled(true)
  })
  await sendState('background')
  expect(screen.queryByRole('button', { name: /Saldo rahasia/ })).toBeTruthy()

  await finish(CANCELLED)
  await act(async () => {
    await enabling
  })

  expect(screen.queryByRole('button', { name: /Saldo rahasia/ })).toBeNull()
  await sendState('active')
  expect(screen.queryByRole('button', { name: /Saldo rahasia/ })).toBeTruthy()
})
