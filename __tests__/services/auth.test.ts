/**
 * Test service PIN. SecureStore diganti peta di memori yang bertahan saat modul dimuat ulang,
 * sehingga "aplikasi dimulai ulang" bisa ditiru.
 */
import type * as Auth from '@/services/auth'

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

const PIN = '482915'
const WRONG_PIN = '000000'
const LOCK_MS = 30_000
const START_WALL_CLOCK = 1_800_000_000_000
const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000

let monotonicNow: number
let auth: typeof Auth

/** Memuat modul dari nol, seperti proses aplikasi yang baru dibuka. */
function restartApp(): void {
  jest.resetModules()
  auth = jest.requireActual<typeof Auth>('@/services/auth')
}

/** Memasukkan PIN salah sebanyak `times`, mengembalikan hasil terakhir. */
async function enterWrongPin(times: number): Promise<Auth.VerifyPinResult> {
  let result: Auth.VerifyPinResult = { ok: false }
  for (let i = 0; i < times; i += 1) result = await auth.verifyPin(WRONG_PIN)
  return result
}

beforeEach(async () => {
  mockStore.clear()
  mockGetItem.mockReset().mockImplementation(async (key: string) => mockStore.get(key) ?? null)
  mockSetItem.mockReset().mockImplementation(async (key: string, value: string) => {
    mockStore.set(key, value)
  })
  monotonicNow = 1_000
  jest.spyOn(performance, 'now').mockImplementation(() => monotonicNow)
  jest.spyOn(Date, 'now').mockReturnValue(START_WALL_CLOCK)
  restartApp()
  await auth.setPin(PIN)
})

afterEach(() => {
  jest.restoreAllMocks()
})

describe('penyimpanan PIN', () => {
  it('tidak menyimpan PIN sebagai teks asli', () => {
    const stored = [...mockStore.values()].join()

    expect(stored).not.toContain(PIN)
    expect(mockStore.get('pin_hash')).toMatch(/^[0-9a-f]{32}:[0-9a-f]{64}$/)
  })

  it('memberi salt baru sehingga PIN yang sama menghasilkan hash berbeda', async () => {
    const first = mockStore.get('pin_hash')

    await auth.setPin(PIN)

    expect(mockStore.get('pin_hash')).not.toBe(first)
  })

  it('tidak mencatat apa pun ke log', async () => {
    const spies = (['log', 'warn', 'error', 'info', 'debug'] as const).map((method) =>
      jest.spyOn(console, method),
    )

    await auth.verifyPin(PIN)
    await enterWrongPin(5)

    spies.forEach((spy) => expect(spy).not.toHaveBeenCalled())
  })

  it('melaporkan PIN belum ada lalu ada', async () => {
    mockStore.clear()

    await expect(auth.hasPin()).resolves.toBe(false)
    await auth.setPin(PIN)

    await expect(auth.hasPin()).resolves.toBe(true)
  })

  it('menolak PIN yang bukan 6 angka tanpa mengubah PIN lama', async () => {
    await expect(auth.setPin('12345')).rejects.toMatchObject({ code: 'UNKNOWN' })
    await expect(auth.verifyPin('abc')).rejects.toMatchObject({ code: 'UNKNOWN' })

    await expect(auth.verifyPin(PIN)).resolves.toEqual({ ok: true })
  })

  it('mengganti PIN: yang lama ditolak, yang baru diterima', async () => {
    await auth.setPin('111222')

    await expect(auth.verifyPin(PIN)).resolves.toEqual({ ok: false })
    await expect(auth.verifyPin('111222')).resolves.toEqual({ ok: true })
  })
})

describe('pembatasan percobaan', () => {
  it('menahan 30 detik pada salah ke-5, bukan sebelumnya', async () => {
    await expect(enterWrongPin(4)).resolves.toEqual({ ok: false })

    await expect(enterWrongPin(1)).resolves.toEqual({
      ok: false,
      lockedUntil: START_WALL_CLOCK + LOCK_MS,
    })
  })

  it('menolak PIN benar selama ditahan, lalu menerimanya setelah habis', async () => {
    await enterWrongPin(5)
    monotonicNow += LOCK_MS - 1

    await expect(auth.verifyPin(PIN)).resolves.toMatchObject({ ok: false })
    monotonicNow += 1

    await expect(auth.verifyPin(PIN)).resolves.toEqual({ ok: true })
  })

  it('memberi 5 percobaan lagi setelah tahanan habis', async () => {
    await enterWrongPin(5)
    monotonicNow += LOCK_MS

    await expect(enterWrongPin(4)).resolves.toEqual({ ok: false })
    await expect(enterWrongPin(1)).resolves.toHaveProperty('lockedUntil')
  })

  it('mengulang hitungan dari nol setelah PIN benar', async () => {
    await enterWrongPin(4)
    await auth.verifyPin(PIN)

    await expect(enterWrongPin(4)).resolves.toEqual({ ok: false })
  })

  it('mempertahankan hitungan salah setelah aplikasi dimulai ulang', async () => {
    await enterWrongPin(4)
    restartApp()

    await expect(enterWrongPin(1)).resolves.toHaveProperty('lockedUntil')
  })

  it('mengulang tahanan penuh bila aplikasi ditutup saat ditahan', async () => {
    await enterWrongPin(5)
    restartApp()

    await expect(auth.verifyPin(PIN)).resolves.toEqual({
      ok: false,
      lockedUntil: START_WALL_CLOCK + LOCK_MS,
    })
    monotonicNow += LOCK_MS

    await expect(auth.verifyPin(PIN)).resolves.toEqual({ ok: true })
  })

  it.each([
    ['dimundurkan', -ONE_YEAR_MS],
    ['dimajukan', ONE_YEAR_MS],
  ])('tetap menahan bila jam HP %s, juga setelah mulai ulang', async (_label, shift) => {
    await enterWrongPin(5)
    jest.spyOn(Date, 'now').mockReturnValue(START_WALL_CLOCK + shift)

    await expect(auth.verifyPin(PIN)).resolves.toMatchObject({ ok: false })
    restartApp()

    await expect(auth.verifyPin(PIN)).resolves.toMatchObject({ ok: false })
  })

  it('setPin mengakhiri tahanan (alur lupa PIN lewat biometrik)', async () => {
    await enterWrongPin(5)

    await auth.setPin('111222')

    await expect(auth.verifyPin('111222')).resolves.toEqual({ ok: true })
  })
})

describe('status tahanan', () => {
  it('null bila tidak ditahan', async () => {
    await enterWrongPin(4)

    await expect(auth.getPinLockedUntil()).resolves.toBeNull()
  })

  it('melaporkan sisa tahanan, dan tahanan penuh setelah aplikasi dibuka ulang', async () => {
    await enterWrongPin(5)
    monotonicNow += 10_000

    await expect(auth.getPinLockedUntil()).resolves.toBe(START_WALL_CLOCK + 20_000)
    restartApp()

    await expect(auth.getPinLockedUntil()).resolves.toBe(START_WALL_CLOCK + LOCK_MS)
  })

  it('tidak memulai tahanan baru setelah status melihat tahanan habis', async () => {
    await enterWrongPin(5)
    monotonicNow += LOCK_MS

    await expect(auth.getPinLockedUntil()).resolves.toBeNull()

    await expect(auth.getPinLockedUntil()).resolves.toBeNull()
    await expect(auth.verifyPin(PIN)).resolves.toEqual({ ok: true })
  })
})

describe('percobaan bersamaan', () => {
  it('menghitung semua percobaan yang dikirim sekaligus', async () => {
    const results = await Promise.all(Array.from({ length: 8 }, () => auth.verifyPin(WRONG_PIN)))

    expect(results.map((result) => 'lockedUntil' in result)).toEqual([
      false,
      false,
      false,
      false,
      true,
      true,
      true,
      true,
    ])
    expect(mockStore.get('pin_failed_count')).toBe('5')
  })

  it('tidak memeriksa PIN benar yang menyusul setelah 5 tebakan', async () => {
    const guesses = [...Array.from({ length: 5 }, () => WRONG_PIN), PIN]

    const results = await Promise.all(guesses.map((guess) => auth.verifyPin(guess)))

    expect(results[5]).toMatchObject({ ok: false })
  })

  it('antrean tetap jalan setelah satu operasi gagal', async () => {
    mockSetItem.mockRejectedValueOnce(new Error('penuh'))

    const failed = auth.verifyPin(PIN)
    const next = auth.verifyPin(PIN)

    await expect(failed).rejects.toMatchObject({ code: 'DB_WRITE_FAILED' })
    await expect(next).resolves.toEqual({ ok: true })
  })
})

describe('SecureStore gagal atau data rusak', () => {
  it('melempar DB_READ_FAILED, bukan "belum ada PIN", bila tidak bisa dibaca', async () => {
    mockGetItem.mockRejectedValue(new Error('keystore'))

    await expect(auth.hasPin()).rejects.toMatchObject({ code: 'DB_READ_FAILED' })
    await expect(auth.verifyPin(PIN)).rejects.toMatchObject({ code: 'DB_READ_FAILED' })
  })

  it('tidak mencocokkan PIN bila percobaan tidak bisa dicatat', async () => {
    mockSetItem.mockRejectedValue(new Error('penuh'))

    await expect(auth.verifyPin(PIN)).rejects.toMatchObject({ code: 'DB_WRITE_FAILED' })
  })

  it('mempertahankan PIN lama bila PIN baru gagal disimpan', async () => {
    mockSetItem.mockImplementation(async (key: string, value: string) => {
      if (key === 'pin_hash') throw new Error('penuh')
      mockStore.set(key, value)
    })

    await expect(auth.setPin('111222')).rejects.toMatchObject({ code: 'DB_WRITE_FAILED' })

    await expect(auth.verifyPin(PIN)).resolves.toEqual({ ok: true })
  })

  it.each(['', 'sampah', `${'a'.repeat(32)}:`, PIN])(
    'menganggap PIN rusak %p tetap ada dan tidak pernah cocok',
    async (record) => {
      mockStore.set('pin_hash', record)

      await expect(auth.hasPin()).resolves.toBe(true)
      await expect(auth.verifyPin(PIN)).rejects.toMatchObject({ code: 'DB_READ_FAILED' })
    },
  )

  it.each(['', 'abc', '-3', '1.5', 'NaN'])(
    'menahan bila hitungan salah rusak: %p',
    async (count) => {
      mockStore.set('pin_failed_count', count)

      await expect(auth.verifyPin(PIN)).resolves.toHaveProperty('lockedUntil')
      monotonicNow += LOCK_MS

      await expect(auth.verifyPin(PIN)).resolves.toEqual({ ok: true })
    },
  )
})
