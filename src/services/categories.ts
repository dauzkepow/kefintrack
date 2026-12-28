/** Query kategori (API.md bagian 3). Baru fungsi baca; kelola kategori menyusul di task 9. */
import { asc, eq } from 'drizzle-orm'

import { categories } from '@/db/schema'
import type { AppDatabase } from '@/db/types'
import type { CategoryType } from '@/lib/category-types'
import { runQuery } from '@/services/run-query'

/** Satu kategori tersimpan. */
export type Category = typeof categories.$inferSelect

/**
 * Mengambil kategori satu jenis, berurutan sesuai waktu dibuat (bawaan lebih dulu).
 *
 * @param db database aplikasi.
 * @param type jenis kategori.
 * @returns daftar kategori.
 * @throws `AppError('DB_READ_FAILED')`.
 */
export async function listCategories(db: AppDatabase, type: CategoryType): Promise<Category[]> {
  return runQuery('DB_READ_FAILED', () =>
    db.select().from(categories).where(eq(categories.type, type)).orderBy(asc(categories.id)).all(),
  )
}
