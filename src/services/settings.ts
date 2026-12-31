/**
 * Pengaturan (API.md bagian 3): yang tidak rahasia di tabel `settings`, API key Gemini di
 * SecureStore agar terenkripsi serta tidak ikut database dan backup.
 */
import { eq } from 'drizzle-orm'

import { settings } from '@/db/schema'
import type { AppDatabase } from '@/db/types'
import { AppError } from '@/lib/errors'
import { cleanApiKey, validateApiKey } from '@/lib/validate-api-key'
import { cleanNickname, DEFAULT_NICKNAME, validateNickname } from '@/lib/validate-nickname'
import { runQuery } from '@/services/run-query'
import { readSecure, writeSecure } from '@/services/secure-store'

const NICKNAME_KEY = 'nickname'
/** Nama entri SecureStore untuk API key; dipakai juga oleh hapus data. */
export const API_KEY_STORE_KEY = 'gemini_api_key'

/**
 * Menyusun query baris nama panggilan; dipakai membaca dan dipantau `useLiveQuery`.
 *
 * @param db database aplikasi.
 * @returns query yang belum dijalankan.
 */
export function selectNickname(db: AppDatabase) {
  return db.select({ value: settings.value }).from(settings).where(eq(settings.key, NICKNAME_KEY))
}

/**
 * Mengambil nama panggilan. Nilai tersimpan yang tidak sah diabaikan.
 *
 * @param db database aplikasi.
 * @returns nama tersimpan, atau "Bayu" bila belum pernah diubah.
 * @throws `AppError('DB_READ_FAILED')`.
 */
export async function getNickname(db: AppDatabase): Promise<string> {
  return runQuery('DB_READ_FAILED', () => {
    const stored = selectNickname(db).get()?.value
    return stored !== undefined && !validateNickname(stored) ? stored : DEFAULT_NICKNAME
  })
}

/**
 * Menyimpan nama panggilan yang sudah dirapikan.
 *
 * @param db database aplikasi.
 * @param name nama dari isian.
 * @returns selesai bila tersimpan; efek samping: menambah atau mengganti satu baris `settings`.
 * @throws `AppError('NICKNAME_REQUIRED')`, `AppError('UNKNOWN')` bila lebih dari 20 karakter,
 *   atau `AppError('DB_WRITE_FAILED')`; nama lama tetap.
 */
export async function setNickname(db: AppDatabase, name: string): Promise<void> {
  const errorCode = validateNickname(name)
  if (errorCode) throw new AppError(errorCode, 'nickname')
  const value = cleanNickname(name)
  runQuery('DB_WRITE_FAILED', () => {
    db.insert(settings)
      .values({ key: NICKNAME_KEY, value })
      .onConflictDoUpdate({ target: settings.key, set: { value } })
      .run()
  })
}

/**
 * Mengambil API key Gemini. Nilainya tidak boleh dicatat ke log.
 *
 * @returns API key tersimpan, atau `null` bila belum diisi.
 * @throws `AppError('DB_READ_FAILED')`.
 */
export function getApiKey(): Promise<string | null> {
  return readSecure(API_KEY_STORE_KEY)
}

/**
 * Menyimpan API key Gemini tanpa spasi dan baris baru hasil tempel.
 *
 * @param key API key dari isian.
 * @returns selesai bila tersimpan; efek samping: menulis SecureStore.
 * @throws `AppError('KEY_MISSING')` bila kosong, `AppError('KEY_INVALID')` bila memuat karakter
 *   di luar ASCII tampak, atau `AppError('DB_WRITE_FAILED')`; key lama tetap.
 */
export async function setApiKey(key: string): Promise<void> {
  const errorCode = validateApiKey(key)
  if (errorCode) throw new AppError(errorCode, 'apiKey')
  await writeSecure(API_KEY_STORE_KEY, cleanApiKey(key))
}
