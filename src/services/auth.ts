/**
 * Kunci aplikasi dengan PIN (API.md bagian 3, PRD F-03).
 *
 * PIN tidak pernah disimpan atau dicatat sebagai teks asli. Yang disimpan di SecureStore
 * (terenkripsi lewat Android Keystore) hanya `salt:SHA-256(salt + PIN)` dan hitungan salah.
 *
 * Hash sengaja satu putaran: PIN 6 angka hanya punya sejuta kemungkinan, sehingga hash
 * berulang yang masih nyaman di HP pun habis ditebak cepat di komputer. Pelindung utamanya
 * adalah SecureStore dan pembatasan percobaan.
 */
import { CryptoDigestAlgorithm, digestStringAsync, getRandomBytesAsync } from 'expo-crypto'
import { getItemAsync, setItemAsync } from 'expo-secure-store'
import { eq } from 'drizzle-orm'

import { settings } from '@/db/schema'
import type { AppDatabase } from '@/db/types'
import { AppError, toErrorCode } from '@/lib/errors'
import { validatePin } from '@/lib/validate-pin'
import { runQuery } from '@/services/run-query'

/** Salah berturut-turut sebanyak ini menahan input. */
export const MAX_PIN_ATTEMPTS = 5
/** Lama input ditahan. */
export const PIN_LOCK_MS = 30_000

// Salt dan hash disatukan dalam satu nilai agar ganti PIN tidak bisa tersimpan separuh.
const PIN_HASH_KEY = 'pin_hash'
// Di database, bukan SecureStore: harus tetap ada bila kunci Keystore hilang.
const PIN_MARKER_KEY = 'pin_created'
const FAILED_COUNT_KEY = 'pin_failed_count'
const SALT_BYTES = 16
const RECORD_PATTERN = /^([0-9a-f]{32}):([0-9a-f]{64})$/
const COUNT_PATTERN = /^[0-9]+$/

/** Hasil pemeriksaan PIN. `lockedUntil` (epoch ms) hanya ada bila input sedang ditahan. */
export type VerifyPinResult = { ok: true } | { ok: false; lockedUntil?: number }

/** Keadaan data PIN di SecureStore. */
export type PinState = 'missing' | 'ready' | 'damaged'

/**
 * Layar yang harus tampil saat aplikasi dibuka. `lost` berarti PIN pernah dibuat tetapi
 * datanya sudah hilang atau rusak.
 */
export type StartupState = 'create' | 'locked' | 'lost'

// Batas tahan diukur dengan jam monoton `performance.now()`, bukan jam HP, agar memajukan atau
// memundurkan jam tidak berpengaruh. Nilainya hilang saat aplikasi ditutup; karena hitungan
// salah tetap tersimpan, tahanan yang belum selesai diulang penuh setelah dibuka lagi.
let lockDeadline: number | null = null
let pendingOperation: Promise<unknown> = Promise.resolve()

/**
 * Mengantrekan operasi PIN agar percobaan bersamaan tidak membaca hitungan yang sama.
 *
 * @param operation operasi yang dijalankan setelah operasi sebelumnya selesai.
 * @returns hasil atau error `operation`.
 */
function serialize<Result>(operation: () => Promise<Result>): Promise<Result> {
  const result = pendingOperation.then(operation)
  // Error sudah diterima pemanggil lewat `result`; di sini hanya dijaga agar antrean tidak macet.
  const settle = () => undefined
  pendingOperation = result.then(settle, settle)
  return result
}

/**
 * Membaca satu nilai SecureStore.
 *
 * @param key nama nilai.
 * @returns isinya, atau `null` bila belum ada.
 * @throws `AppError('DB_READ_FAILED')`; pesan asli dibuang.
 */
async function readSecure(key: string): Promise<string | null> {
  try {
    return await getItemAsync(key)
  } catch {
    throw new AppError('DB_READ_FAILED')
  }
}

/**
 * Menulis satu nilai SecureStore.
 *
 * @param key nama nilai.
 * @param value isi baru.
 * @throws `AppError('DB_WRITE_FAILED')`; pesan asli dibuang.
 */
async function writeSecure(key: string, value: string): Promise<void> {
  try {
    await setItemAsync(key, value)
  } catch {
    throw new AppError('DB_WRITE_FAILED')
  }
}

/**
 * Membaca hitungan salah. Nilai rusak dianggap sudah mencapai batas, bukan nol.
 *
 * @returns jumlah salah berturut-turut.
 * @throws `AppError('DB_READ_FAILED')`.
 */
async function readFailedCount(): Promise<number> {
  const stored = await readSecure(FAILED_COUNT_KEY)
  if (stored === null) return 0
  return COUNT_PATTERN.test(stored) ? Number(stored) : MAX_PIN_ATTEMPTS
}

/**
 * Menghitung hash PIN.
 *
 * @param salt salt heksadesimal.
 * @param pin PIN 6 angka.
 * @returns SHA-256 heksadesimal.
 */
function hashPin(salt: string, pin: string): Promise<string> {
  return digestStringAsync(CryptoDigestAlgorithm.SHA256, salt + pin)
}

/**
 * Membuat hasil "ditahan" dalam jam HP, untuk hitung mundur di layar.
 *
 * @param remainingMs sisa tahanan.
 * @returns hasil gagal dengan `lockedUntil`.
 */
function lockedResult(remainingMs: number): VerifyPinResult {
  return { ok: false, lockedUntil: Date.now() + Math.ceil(remainingMs) }
}

/**
 * Mengambil hitungan salah yang berlaku untuk percobaan baru, sambil menegakkan tahanan.
 *
 * @returns hitungan salah, atau sisa tahanan bila input masih ditahan.
 *   Efek samping: memulai tahanan yang belum berjalan, atau mengakhiri yang sudah habis.
 * @throws `AppError('DB_READ_FAILED' | 'DB_WRITE_FAILED')`.
 */
async function checkLock(): Promise<{ failedCount: number } | { remainingMs: number }> {
  const failedCount = await readFailedCount()
  if (failedCount < MAX_PIN_ATTEMPTS) return { failedCount }

  lockDeadline ??= performance.now() + PIN_LOCK_MS
  const remainingMs = lockDeadline - performance.now()
  if (remainingMs > 0) return { remainingMs }

  // Disimpan dulu: tanpa ini, pemeriksaan berikutnya memulai tahanan baru dari hitungan lama.
  await writeSecure(FAILED_COUNT_KEY, '0')
  lockDeadline = null
  return { failedCount: 0 }
}

/**
 * Membandingkan PIN dengan yang tersimpan.
 *
 * @param pin PIN 6 angka.
 * @returns `true` bila cocok.
 * @throws `AppError('DB_READ_FAILED')` bila PIN tidak terbaca, belum ada, atau rusak.
 */
async function matchesStoredPin(pin: string): Promise<boolean> {
  const record = RECORD_PATTERN.exec((await readSecure(PIN_HASH_KEY)) ?? '')
  if (!record) throw new AppError('DB_READ_FAILED')
  const [, salt, storedHash] = record
  return (await hashPin(salt, pin)) === storedHash
}

/**
 * Menjalankan satu percobaan PIN.
 *
 * Percobaan dicatat sebagai salah **sebelum** dicocokkan, supaya menutup aplikasi di tengah
 * pemeriksaan tidak memberi percobaan gratis. PIN benar lalu mengembalikan hitungan ke nol.
 *
 * @param pin PIN 6 angka.
 * @returns hasil percobaan.
 * @throws `AppError('DB_READ_FAILED' | 'DB_WRITE_FAILED')`; aplikasi harus tetap terkunci.
 */
async function attemptPin(pin: string): Promise<VerifyPinResult> {
  const lock = await checkLock()
  if ('remainingMs' in lock) return lockedResult(lock.remainingMs)

  const nextCount = lock.failedCount + 1
  await writeSecure(FAILED_COUNT_KEY, String(nextCount))

  if (await matchesStoredPin(pin)) {
    await writeSecure(FAILED_COUNT_KEY, '0')
    return { ok: true }
  }
  if (nextCount < MAX_PIN_ATTEMPTS) return { ok: false }

  lockDeadline = performance.now() + PIN_LOCK_MS
  return lockedResult(PIN_LOCK_MS)
}

/**
 * Memeriksa apakah PIN sudah dibuat. Data PIN yang rusak tetap dihitung ada, supaya
 * kerusakan tidak membuka jalan membuat PIN baru.
 *
 * @returns `true` bila ada.
 * @throws `AppError('DB_READ_FAILED')`; jangan dianggap "belum ada PIN".
 */
export async function hasPin(): Promise<boolean> {
  return (await getPinState()) !== 'missing'
}

/**
 * Memeriksa data PIN tanpa mengubahnya.
 *
 * @returns `missing` bila tidak ada, `damaged` bila bentuknya rusak, atau `ready`.
 * @throws `AppError('DB_READ_FAILED')`.
 */
export async function getPinState(): Promise<PinState> {
  const stored = await readSecure(PIN_HASH_KEY)
  if (stored === null) return 'missing'
  return RECORD_PATTERN.test(stored) ? 'ready' : 'damaged'
}

/**
 * Memeriksa sisa tahanan, agar hitung mundur tampil juga setelah aplikasi dibuka ulang.
 *
 * @returns waktu tahanan berakhir (epoch ms), atau `null` bila input tidak ditahan.
 *   Efek samping: memulai tahanan yang belum berjalan, atau mengakhiri yang sudah habis.
 * @throws `AppError('DB_READ_FAILED' | 'DB_WRITE_FAILED')`.
 */
export function getPinLockedUntil(): Promise<number | null> {
  return serialize(async () => {
    const lock = await checkLock()
    return 'remainingMs' in lock ? Date.now() + Math.ceil(lock.remainingMs) : null
  })
}

/**
 * Mencatat di database bahwa PIN pernah dibuat. Kegagalan hanya dicatat kodenya, karena PIN
 * sudah tersimpan dan penanda ditulis ulang saat aplikasi dibuka berikutnya.
 *
 * @param db database aplikasi.
 * @returns tidak ada; efek samping: menambah satu baris `settings` bila belum ada.
 */
function rememberPinCreated(db: AppDatabase): void {
  try {
    runQuery('DB_WRITE_FAILED', () => {
      db.insert(settings).values({ key: PIN_MARKER_KEY, value: '1' }).onConflictDoNothing().run()
    })
  } catch (error) {
    console.warn(toErrorCode(error))
  }
}

/**
 * Menentukan layar pembuka. Data yang hilang tidak dianggap "belum pernah punya PIN",
 * supaya aplikasi tidak diam-diam terbuka seperti baru. Tidak ada data yang dihapus.
 *
 * @param db database aplikasi.
 * @returns lihat `StartupState`. Efek samping: melengkapi penanda bila PIN ada.
 * @throws `AppError('DB_READ_FAILED')`; aplikasi harus tetap terkunci.
 */
export async function getStartupState(db: AppDatabase): Promise<StartupState> {
  const pinState = await getPinState()
  if (pinState === 'ready') {
    rememberPinCreated(db)
    return 'locked'
  }
  if (pinState === 'damaged') return 'lost'

  const marker = runQuery('DB_READ_FAILED', () =>
    db.select().from(settings).where(eq(settings.key, PIN_MARKER_KEY)).get(),
  )
  return marker ? 'lost' : 'create'
}

/**
 * Menyimpan PIN baru beserta penandanya.
 *
 * @param db database aplikasi.
 * @param pin PIN 6 angka yang sudah diulang dengan benar.
 * @returns selesai bila PIN tersimpan; efek samping: menulis SecureStore dan database.
 * @throws sama dengan `setPin`.
 */
export async function saveNewPin(db: AppDatabase, pin: string): Promise<void> {
  await setPin(pin)
  rememberPinCreated(db)
}

/**
 * Menyimpan PIN baru dan menghapus hitungan salah. Tidak memeriksa PIN lama: untuk ganti PIN
 * (F-03.8) pemanggil wajib memanggil `verifyPin` lebih dulu.
 *
 * @param pin PIN 6 angka yang sudah diulang dengan benar.
 * @returns selesai bila tersimpan; efek samping: menulis SecureStore.
 * @throws `AppError('UNKNOWN')` bila bukan 6 angka, atau `AppError('DB_WRITE_FAILED')`;
 *   PIN lama tetap.
 */
export async function setPin(pin: string): Promise<void> {
  const errorCode = validatePin(pin)
  if (errorCode) throw new AppError(errorCode, 'pin')

  return serialize(async () => {
    const saltBytes = await getRandomBytesAsync(SALT_BYTES)
    const salt = Array.from(saltBytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
    const record = `${salt}:${await hashPin(salt, pin)}`

    // Hitungan dihapus lebih dulu: bila penulisan hash gagal, PIN lama masih utuh.
    await writeSecure(FAILED_COUNT_KEY, '0')
    await writeSecure(PIN_HASH_KEY, record)
    lockDeadline = null
  })
}

/**
 * Memeriksa PIN dengan pembatasan percobaan (F-03.4).
 *
 * @param pin PIN 6 angka.
 * @returns `{ ok: true }`, atau `{ ok: false }` dengan `lockedUntil` bila input ditahan.
 *   Efek samping: memperbarui hitungan salah.
 * @throws `AppError('UNKNOWN')` bila bukan 6 angka, atau
 *   `AppError('DB_READ_FAILED' | 'DB_WRITE_FAILED')`.
 */
export async function verifyPin(pin: string): Promise<VerifyPinResult> {
  const errorCode = validatePin(pin)
  if (errorCode) throw new AppError(errorCode, 'pin')

  return serialize(() => attemptPin(pin))
}
