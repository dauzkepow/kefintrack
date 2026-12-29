/** Pengaturan tidak rahasia di tabel `settings` (API.md bagian 3). */
import { eq } from 'drizzle-orm'

import { settings } from '@/db/schema'
import type { AppDatabase } from '@/db/types'
import { AppError } from '@/lib/errors'
import { cleanNickname, DEFAULT_NICKNAME, validateNickname } from '@/lib/validate-nickname'
import { runQuery } from '@/services/run-query'

const NICKNAME_KEY = 'nickname'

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
