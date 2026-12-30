/** Test saklar biometrik di Pengaturan (F-03.5). */
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { AppState, type AppStateStatus } from 'react-native'

import { SecuritySection } from '@/features/pengaturan/security-section'

const mockStore = new Map<string, string>()
const mockGetItem = jest.fn()
const mockSetItem = jest.fn()
const mockHasHardware = jest.fn()
const mockIsEnrolled = jest.fn()
const mockAuthenticate = jest.fn()
const mockLevel = jest.fn()

jest.mock('expo-secure-store', () => ({
  getItemAsync: (key: string) => mockGetItem(key),
  setItemAsync: (key: string, value: string) => mockSetItem(key, value),
}))
jest.mock('expo-local-authentication', () => ({
  hasHardwareAsync: () => mockHasHardware(),
  isEnrolledAsync: () => mockIsEnrolled(),
  getEnrolledLevelAsync: () => mockLevel(),
  SecurityLevel: { NONE: 0, SECRET: 1, BIOMETRIC_WEAK: 2, BIOMETRIC_STRONG: 3 },
  authenticateAsync: () => mockAuthenticate(),
}))

// Render pertama tanpa cache transformasi bisa melewati batas bawaan 5 detik.
jest.setTimeout(15000)

let changeAppState: (state: AppStateStatus) => void

/** Merender kelompok "Keamanan" dan menunggu pembacaan selesai. */
async function openSection() {
  await render(<SecuritySection />)
  await act(async () => {})
}

const toggle = () => screen.getByLabelText('Sidik jari atau wajah')

/** Menggeser saklar. */
async function flip(on: boolean) {
  await fireEvent(toggle(), 'valueChange', on)
  await act(async () => {})
}

beforeEach(() => {
  mockStore.clear()
  mockGetItem.mockReset().mockImplementation(async (key: string) => mockStore.get(key) ?? null)
  mockSetItem.mockReset().mockImplementation(async (key: string, value: string) => {
    mockStore.set(key, value)
  })
  mockHasHardware.mockReset().mockResolvedValue(true)
  mockIsEnrolled.mockReset().mockResolvedValue(true)
  mockLevel.mockReset().mockResolvedValue(3)
  mockAuthenticate.mockReset().mockResolvedValue({ success: true })
  jest.spyOn(console, 'warn').mockImplementation(() => {})
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    changeAppState = listener
    return { remove: jest.fn() }
  })
})

afterEach(() => {
  jest.restoreAllMocks()
})

it('menyala setelah verifikasi, lalu bisa dimatikan', async () => {
  await openSection()

  await flip(true)
  expect(toggle().props.value).toBe(true)
  await flip(false)

  expect(toggle().props.value).toBe(false)
  expect(mockStore.get('biometric_enabled')).toBe('0')
  expect(mockAuthenticate).toHaveBeenCalledTimes(1)
})

it.each([
  ['user_cancel', 0],
  ['lockout', 1],
])('tetap mati bila verifikasi berakhir %s', async (error, messageCount) => {
  mockAuthenticate.mockResolvedValue({ success: false, error })
  await openSection()

  await flip(true)

  expect(toggle().props.value).toBe(false)
  expect(mockStore.size).toBe(0)
  expect(screen.queryAllByText('Gagal. Coba lagi.')).toHaveLength(messageCount)
})

it.each([
  ['tanpa sensor', mockHasHardware, 'HP ini tidak mendukung sidik jari atau wajah'],
  ['belum didaftari', mockIsEnrolled, 'Daftarkan sidik jari atau wajah di pengaturan HP dulu'],
])('nonaktif dengan alasan bila %s', async (_label, mockCheck, reason) => {
  mockStore.set('biometric_enabled', '1')
  mockCheck.mockResolvedValue(false)

  await openSection()

  expect(screen.getByText(reason)).toBeTruthy()
  expect(toggle().props.disabled).toBe(true)
  expect(toggle().props.value).toBe(false)
})

it('membaca ulang kemampuan HP saat kembali ke depan', async () => {
  mockIsEnrolled.mockResolvedValue(false)
  await openSection()
  mockIsEnrolled.mockResolvedValue(true)

  await act(async () => changeAppState('active'))

  expect(screen.queryByText(/Daftarkan/)).toBeNull()
  expect(toggle().props.disabled).toBe(false)
})

it('menampilkan gagal baca dengan "Coba lagi"', async () => {
  mockGetItem.mockRejectedValue(new Error('keystore'))
  await openSection()

  expect(screen.getByText('Data tidak bisa dibaca')).toBeTruthy()
  mockGetItem.mockResolvedValue(null)
  await fireEvent.press(screen.getByRole('button', { name: 'Coba lagi' }))
  await act(async () => {})

  expect(toggle().props.value).toBe(false)
})

it('menampilkan pesan bila gagal menyimpan', async () => {
  mockSetItem.mockRejectedValue(new Error('penuh'))
  await openSection()

  await flip(true)

  expect(screen.getByText('Gagal menyimpan. Coba lagi.')).toBeTruthy()
  expect(toggle().props.value).toBe(false)
})

it('mati dengan alasan bila hanya ada biometrik lemah (F3-02)', async () => {
  mockStore.set('biometric_enabled', '1')
  mockLevel.mockResolvedValue(2)

  await openSection()

  expect(screen.getByText(/Kunci wajah di HP ini kurang aman/)).toBeTruthy()
  expect(toggle().props.disabled).toBe(true)
  expect(toggle().props.value).toBe(false)
})
