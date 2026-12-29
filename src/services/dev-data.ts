/** Pintu layar ke data uji varian dev, dengan error yang seragam. */
import { deleteSeedData, insertSeedData, isDevVariant } from '@/db/seed-dev'
import type { AppDatabase } from '@/db/types'
import { runQuery } from '@/services/run-query'

export { isDevVariant }

/**
 * Menambahkan data uji.
 *
 * @param db database aplikasi.
 * @returns jumlah transaksi yang ditambahkan; efek samping: lihat `insertSeedData`.
 * @throws `AppError('DB_WRITE_FAILED')`, atau `UNKNOWN` di luar varian dev.
 */
export async function addDevData(db: AppDatabase): Promise<number> {
  return runQuery('DB_WRITE_FAILED', () => insertSeedData(db))
}

/**
 * Menghapus data uji saja.
 *
 * @param db database aplikasi.
 * @returns jumlah transaksi yang dihapus; efek samping: lihat `deleteSeedData`.
 * @throws `AppError('DB_WRITE_FAILED')`, atau `UNKNOWN` di luar varian dev.
 */
export async function removeDevData(db: AppDatabase): Promise<number> {
  return runQuery('DB_WRITE_FAILED', () => deleteSeedData(db))
}
