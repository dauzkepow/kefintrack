/** Test biometrik di service kunci, dengan SecureStore dan sensor tiruan. */
import { Platform } from 'react-native'

import {
  authenticateBiometric,
  authorizePinRecovery,
  canUnlockWithBiometric,
  isBiometricAvailable,
  isBiometricPromptOpen,
  setBiometricEnabled,
  setPin,
  subscribeBiometricPromptClose,
  unlockWithBiometric,
  verifyPin,
} from '@/services/auth'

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
  authenticateAsync: (options: object) => mockAuthenticate(options),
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

const PIN = '482915'
const WRONG_PIN = '000000'
const PROMPT = { title: 'Judul', cancelLabel: 'Pakai PIN' }

/** Salah PIN sebanyak `times` kali. */
async function failPin(times: number) {
  for (let i = 0; i < times; i += 1) await verifyPin(WRONG_PIN)
}

beforeEach(async () => {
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
  await setPin(PIN)
})

afterEach(() => {
  jest.restoreAllMocks()
})

describe('isBiometricAvailable (F-03.5)', () => {
  it('melaporkan HP tanpa sensor', async () => {
    mockHasHardware.mockResolvedValue(false)

    expect(await isBiometricAvailable()).toEqual({ available: false, reason: 'unsupported' })
  })

  it('melaporkan sensor yang belum didaftari', async () => {
    mockIsEnrolled.mockResolvedValue(false)

    expect(await isBiometricAvailable()).toEqual({ available: false, reason: 'not_enrolled' })
  })

  it('menganggap tidak mendukung bila pemeriksaan gagal', async () => {
    mockHasHardware.mockRejectedValue(new Error('native'))

    expect(await isBiometricAvailable()).toEqual({ available: false, reason: 'unsupported' })
  })
})

describe('authenticateBiometric', () => {
  it('tidak memakai PIN atau pola HP sebagai cadangan', async () => {
    await authenticateBiometric(PROMPT)

    expect(mockAuthenticate).toHaveBeenCalledWith({
      promptMessage: 'Judul',
      cancelLabel: 'Pakai PIN',
      disableDeviceFallback: true,
      biometricsSecurityLevel: 'strong',
    })
  })

  it.each([
    ['user_cancel', 'cancelled'],
    ['system_cancel', 'cancelled'],
    ['app_cancel', 'cancelled'],
    ['lockout', 'failed'],
    ['not_enrolled', 'failed'],
  ])('memetakan %s menjadi %s', async (error, expected) => {
    mockAuthenticate.mockResolvedValue({ success: false, error })

    expect(await authenticateBiometric(PROMPT)).toBe(expected)
  })

  it('gagal dan menutup penanda dialog bila modul native melempar', async () => {
    mockAuthenticate.mockRejectedValue(new Error('activity'))

    expect(await authenticateBiometric(PROMPT)).toBe('failed')
    expect(isBiometricPromptOpen()).toBe(false)
  })

  it('tidak membuka dialog kedua selagi yang pertama terbuka', async () => {
    let finish: (result: object) => void = () => {}
    mockAuthenticate.mockReturnValue(new Promise((resolve) => (finish = resolve)))

    const first = authenticateBiometric(PROMPT)

    expect(isBiometricPromptOpen()).toBe(true)
    expect(await authenticateBiometric(PROMPT)).toBe('cancelled')
    finish({ success: true })
    expect(await first).toBe('success')
    expect(mockAuthenticate).toHaveBeenCalledTimes(1)
    expect(isBiometricPromptOpen()).toBe(false)
  })
})

describe('setBiometricEnabled', () => {
  it('menyimpan hanya setelah verifikasi lolos', async () => {
    mockAuthenticate.mockResolvedValue({ success: false, error: 'user_cancel' })

    expect(await setBiometricEnabled(true)).toBe('cancelled')
    expect(await canUnlockWithBiometric()).toBe(false)
    mockAuthenticate.mockResolvedValue({ success: true })
    expect(await setBiometricEnabled(true)).toBe('success')
    expect(await canUnlockWithBiometric()).toBe(true)
  })

  it('tidak bisa diaktifkan bila HP tidak bisa', async () => {
    mockIsEnrolled.mockResolvedValue(false)

    expect(await setBiometricEnabled(true)).toBe('failed')
    expect(mockAuthenticate).not.toHaveBeenCalled()
    expect(mockStore.has('biometric_enabled')).toBe(false)
  })

  it('mematikan tanpa dialog', async () => {
    await setBiometricEnabled(true)
    mockAuthenticate.mockClear()

    await setBiometricEnabled(false)

    expect(mockAuthenticate).not.toHaveBeenCalled()
    expect(await canUnlockWithBiometric()).toBe(false)
  })

  it('melempar error bila gagal menyimpan', async () => {
    mockSetItem.mockRejectedValue(new Error('penuh'))

    await expect(setBiometricEnabled(true)).rejects.toMatchObject({ code: 'DB_WRITE_FAILED' })
  })
})

describe('unlockWithBiometric (F-03.3, F-03.4)', () => {
  beforeEach(async () => {
    await setBiometricEnabled(true)
    mockAuthenticate.mockClear()
  })

  it('mengakhiri deretan salah PIN bila lolos', async () => {
    await failPin(4)

    expect(await unlockWithBiometric(PROMPT)).toEqual({ status: 'success' })
    expect(await verifyPin(WRONG_PIN)).toEqual({ ok: false })
  })

  it('tidak mengubah hitungan salah bila dibatalkan', async () => {
    await failPin(4)
    mockAuthenticate.mockResolvedValue({ success: false, error: 'user_cancel' })

    expect(await unlockWithBiometric(PROMPT)).toEqual({ status: 'cancelled' })
    expect(mockStore.get('pin_failed_count')).toBe('4')
  })

  it('tidak menampilkan dialog selama ditahan', async () => {
    await failPin(5)

    expect(await unlockWithBiometric(PROMPT)).toMatchObject({ status: 'held' })
    expect(mockAuthenticate).not.toHaveBeenCalled()
    expect(mockStore.get('pin_failed_count')).toBe('5')
  })

  it('tidak membuka bila tahanan mulai selagi dialog terbuka', async () => {
    mockAuthenticate.mockImplementation(async () => {
      await failPin(5)
      return { success: true }
    })

    expect(await unlockWithBiometric(PROMPT)).toMatchObject({ status: 'held' })
  })

  it('tidak membuka bila saklar mati', async () => {
    mockStore.set('biometric_enabled', '0')

    expect(await unlockWithBiometric(PROMPT)).toEqual({ status: 'failed' })
    expect(mockAuthenticate).not.toHaveBeenCalled()
  })

  it.each([
    ['hilang', () => mockStore.delete('pin_hash')],
    ['rusak', () => mockStore.set('pin_hash', 'sampah')],
  ])('tidak membuka bila data PIN %s', async (_label, breakPin) => {
    breakPin()

    await expect(unlockWithBiometric(PROMPT)).rejects.toMatchObject({ code: 'DB_READ_FAILED' })
    expect(mockAuthenticate).not.toHaveBeenCalled()
  })

  it('tidak menawarkan bila saklar gagal dibaca', async () => {
    mockGetItem.mockRejectedValue(new Error('keystore'))

    expect(await canUnlockWithBiometric()).toBe(false)
  })
})

describe('hanya biometrik kelas kuat (F3-02)', () => {
  beforeEach(async () => {
    await setBiometricEnabled(true)
    mockAuthenticate.mockClear()
    mockLevel.mockResolvedValue(2)
  })

  it('melaporkan biometrik lemah sebagai tidak bisa dipakai', async () => {
    expect(await isBiometricAvailable()).toEqual({ available: false, reason: 'not_strong' })
  })

  it('tidak membuka kunci atau mengaktifkan saklar, tanpa menampilkan dialog', async () => {
    expect(await canUnlockWithBiometric()).toBe(false)
    expect(await unlockWithBiometric(PROMPT)).toEqual({ status: 'failed' })
    expect(await setBiometricEnabled(true)).toBe('failed')
    expect(mockAuthenticate).not.toHaveBeenCalled()
  })
})

describe('authorizePinRecovery (F3-01)', () => {
  it('mengizinkan kunci layar HP sebagai cadangan biometrik kuat', async () => {
    expect(await authorizePinRecovery('Judul')).toBe('success')
    expect(mockAuthenticate).toHaveBeenCalledWith({
      promptMessage: 'Judul',
      disableDeviceFallback: false,
      biometricsSecurityLevel: 'strong',
    })
  })

  it.each([
    [26, 'strong'],
    [27, 'strong'],
    [28, 'weak'],
    [29, 'weak'],
    [30, 'strong'],
    [36, 'strong'],
  ])('di API %i meminta kelas %s bersama kunci layar', async (version, level) => {
    jest.replaceProperty(Platform, 'OS', 'android')
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(version)

    await authorizePinRecovery('Judul')

    expect(mockAuthenticate).toHaveBeenCalledWith(
      expect.objectContaining({ disableDeviceFallback: false, biometricsSecurityLevel: level }),
    )
  })

  it.each([28, 29])('di API %i buka kunci tetap hanya kelas kuat', async (version) => {
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(version)

    await authenticateBiometric(PROMPT)

    expect(mockAuthenticate).toHaveBeenCalledWith(
      expect.objectContaining({ biometricsSecurityLevel: 'strong' }),
    )
  })

  it('tetap meminta kunci layar bila HP tanpa biometrik', async () => {
    mockLevel.mockResolvedValue(1)

    await authorizePinRecovery('Judul')

    expect(mockAuthenticate).toHaveBeenCalledTimes(1)
  })

  it('lolos tanpa dialog hanya bila HP tidak punya kunci layar', async () => {
    mockLevel.mockResolvedValue(0)

    expect(await authorizePinRecovery('Judul')).toBe('success')
    expect(mockAuthenticate).not.toHaveBeenCalled()
  })

  it.each([
    ['user_cancel', 'cancelled'],
    ['lockout', 'failed'],
    ['not_enrolled', 'failed'],
  ])('tidak lolos bila dialog berakhir %s', async (error, expected) => {
    mockAuthenticate.mockResolvedValue({ success: false, error })

    expect(await authorizePinRecovery('Judul')).toBe(expected)
  })

  it('tidak lolos bila tingkat kunci HP gagal dibaca', async () => {
    mockLevel.mockRejectedValue(new Error('native'))

    expect(await authorizePinRecovery('Judul')).toBe('failed')
    expect(mockAuthenticate).not.toHaveBeenCalled()
  })

  it('tidak lolos bila modul native melempar', async () => {
    mockAuthenticate.mockRejectedValue(new Error('activity'))

    expect(await authorizePinRecovery('Judul')).toBe('failed')
  })
})

it('memberi tahu pendengar saat dialog selesai, sampai dilepas', async () => {
  const listener = jest.fn()
  const unsubscribe = subscribeBiometricPromptClose(listener)

  await authenticateBiometric(PROMPT)
  unsubscribe()
  await authenticateBiometric(PROMPT)

  expect(listener).toHaveBeenCalledTimes(1)
})
