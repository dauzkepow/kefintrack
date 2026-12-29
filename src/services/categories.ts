/** Aturan bisnis dan query kategori: daftar, tambah, ganti nama, hapus (API.md bagian 3). */
import { and, asc, eq, ne } from 'drizzle-orm'

import { categories, transactions } from '@/db/schema'
import type { AppDatabase } from '@/db/types'
import { cleanCategoryName, toNameKey } from '@/lib/category-name'
import { canDeleteCategory, canRenameCategory, type CategoryType } from '@/lib/category-types'
import { AppError } from '@/lib/errors'
import { validateCategoryName } from '@/lib/validate-category-name'
import { runQuery } from '@/services/run-query'

/** Satu kategori tersimpan. */
export type Category = typeof categories.$inferSelect

/**
 * Mengambil kategori satu jenis, berurutan menurut id (bawaan lebih dulu).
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

/**
 * Menyusun query paling ringan atas tabel kategori, untuk dipantau `useLiveQuery` agar layar
 * yang menampilkan nama kategori tahu kapan harus membaca ulang.
 *
 * @param db database aplikasi.
 * @returns query yang belum dijalankan.
 */
export function selectCategoryChanges(db: AppDatabase) {
  return db.select({ id: categories.id }).from(categories).limit(1)
}

/** Nama yang akan disimpan beserta jenisnya dan, saat ganti nama, pemiliknya. */
type NameCandidate = {
  type: CategoryType
  name: string
  /** Kategori yang sedang diganti nama, agar tidak dianggap kembar dengan dirinya. */
  ownId?: number
}

/**
 * Memvalidasi nama terhadap kategori lain sejenis, lalu menyusun isi kolom namanya.
 *
 * @param db database aplikasi.
 * @param candidate `type` jenis kategori; `name` nama dari isian; `ownId` kategori yang
 *   sedang diganti nama.
 * @returns `name` rapi dan `nameKey`.
 * @throws `AppError` berkode hasil `validateCategoryName`.
 */
function toNameColumns(db: AppDatabase, { type, name, ownId }: NameCandidate) {
  const others = db
    .select({ name: categories.name })
    .from(categories)
    .where(and(eq(categories.type, type), ownId ? ne(categories.id, ownId) : undefined))
    .all()
  const errorCode = validateCategoryName(
    name,
    others.map((category) => category.name),
  )
  if (errorCode) throw new AppError(errorCode, 'name')
  return { name: cleanCategoryName(name), nameKey: toNameKey(name) }
}

/**
 * Menambah kategori buatan sendiri.
 *
 * @param db database aplikasi.
 * @param type jenis kategori.
 * @param name nama dari isian.
 * @returns id kategori; efek samping: menambah satu baris di `categories`.
 * @throws `AppError` berkode validasi nama, atau `DB_WRITE_FAILED`.
 */
export async function createCategory(
  db: AppDatabase,
  type: CategoryType,
  name: string,
): Promise<number> {
  return runQuery('DB_WRITE_FAILED', () => {
    const values = { type, ...toNameColumns(db, { type, name }) }
    return db.insert(categories).values(values).returning({ id: categories.id }).get().id
  })
}

/**
 * Mengganti nama kategori. Penanda sistem dan ikon tidak berubah.
 *
 * @param db database aplikasi.
 * @param id kategori.
 * @param name nama baru.
 * @returns selesai bila tersimpan; efek samping: mengubah satu baris.
 * @throws `AppError('CATEGORY_PROTECTED')` untuk "Lainnya", kode validasi nama, atau
 *   `DB_WRITE_FAILED` (juga bila `id` tidak ada).
 */
export async function renameCategory(db: AppDatabase, id: number, name: string): Promise<void> {
  runQuery('DB_WRITE_FAILED', () => {
    const category = db.select().from(categories).where(eq(categories.id, id)).get()
    if (!category) throw new AppError('DB_WRITE_FAILED')
    if (!canRenameCategory(category.systemKey)) throw new AppError('CATEGORY_PROTECTED')

    const values = toNameColumns(db, { type: category.type, name, ownId: id })
    db.update(categories).set(values).where(eq(categories.id, id)).run()
  })
}

/**
 * Menghapus kategori. Transaksinya dipindah ke "Lainnya" sejenis dalam satu transaksi
 * database, jadi tidak ada transaksi yang hilang atau setengah pindah. Menghapus `id` yang
 * sudah tidak ada bukan error.
 *
 * @param db database aplikasi.
 * @param id kategori.
 * @returns selesai bila terhapus; efek samping: mengubah `transactions` dan `categories`.
 * @throws `AppError('CATEGORY_PROTECTED')` untuk kategori sistem, atau `DB_WRITE_FAILED`.
 */
export async function deleteCategory(db: AppDatabase, id: number): Promise<void> {
  runQuery('DB_WRITE_FAILED', () => {
    db.transaction((tx) => {
      const category = tx.select().from(categories).where(eq(categories.id, id)).get()
      if (!category) return
      if (!canDeleteCategory(category.systemKey)) throw new AppError('CATEGORY_PROTECTED')

      const fallback = tx
        .select({ id: categories.id })
        .from(categories)
        .where(and(eq(categories.type, category.type), eq(categories.systemKey, 'other')))
        .get()
      if (!fallback) throw new AppError('DB_WRITE_FAILED')

      tx.update(transactions)
        .set({ categoryId: fallback.id })
        .where(eq(transactions.categoryId, id))
        .run()
      tx.delete(categories).where(eq(categories.id, id)).run()
    })
  })
}
