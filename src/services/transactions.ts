/** Aturan bisnis dan query transaksi: tambah, ubah, hapus, daftar, detail (API.md bagian 3). */
import { and, between, desc, eq, getTableColumns } from 'drizzle-orm'

import { categories, transactions } from '@/db/schema'
import type { AppDatabase } from '@/db/types'
import type { CategoryIconKey, CategorySystemKey, CategoryType } from '@/lib/category-types'
import { AppError } from '@/lib/errors'
import { periodRange } from '@/lib/period'
import type { Range } from '@/lib/range'
import type { TransactionInput } from '@/lib/transaction-types'
import { validateTransaction } from '@/lib/validate-transaction'
import { deletePhoto, keepPhoto } from '@/services/photos'
import { runQuery } from '@/services/run-query'

/** Satu transaksi tersimpan beserta nama, penanda, dan ikon kategorinya (`null` untuk pindah uang). */
export type TransactionWithCategory = typeof transactions.$inferSelect & {
  categoryName: string | null
  categorySystemKey: CategorySystemKey | null
  categoryIconKey: CategoryIconKey | null
}

/**
 * Menentukan kategori yang disimpan: yang dipilih, atau "Lainnya" bila tidak dipilih.
 *
 * @param db database aplikasi.
 * @param type jenis kategori, sama dengan jenis transaksi.
 * @param categoryId pilihan pengguna, bila ada.
 * @returns id kategori yang ada dan sejenis.
 * @throws `AppError('UNKNOWN')` bila pilihan bukan bilangan bulat atau tidak ada yang cocok.
 */
function resolveCategoryId(db: AppDatabase, type: CategoryType, categoryId?: number): number {
  // SQLite mengubah teks '2' menjadi angka 2, jadi bentuk data dari luar (Gemini, antrean)
  // harus diperiksa di sini.
  if (categoryId !== undefined && !Number.isInteger(categoryId)) {
    throw new AppError('UNKNOWN', 'categoryId')
  }
  // Jenis ikut disaring agar pengeluaran tidak tersimpan di kategori pemasukan, yang akan
  // membuat rincian kategori tidak cocok dengan total.
  const wanted =
    categoryId === undefined ? eq(categories.systemKey, 'other') : eq(categories.id, categoryId)
  const category = db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.type, type), wanted))
    .get()
  if (!category) throw new AppError('UNKNOWN', 'categoryId')
  return category.id
}

/**
 * Memvalidasi input lalu merapikannya menjadi isi kolom. Satu-satunya jalan menuju
 * penulisan, karena database tidak punya CHECK.
 *
 * @param db database aplikasi.
 * @param input data dari form, scan, atau antrean.
 * @returns isi kolom selain `id` dan `createdAt`.
 * @throws `AppError` berkode hasil `validateTransaction`, atau `UNKNOWN` untuk kategori salah.
 */
function toColumnValues(db: AppDatabase, input: TransactionInput) {
  const errorCode = validateTransaction(input, Date.now())
  if (errorCode) throw new AppError(errorCode)

  const { type, amount, occurredAt, source, photoFile } = input
  return {
    type,
    amount,
    occurredAt,
    source,
    // `undefined` dilewati Drizzle saat ubah, sehingga foto lama tidak terlepas.
    photoFile,
    // Pemasukan tidak punya biaya, jadi dipaksa 0 agar tidak terhitung sebagai pengeluaran.
    fee: type === 'income' ? 0 : (input.fee ?? 0),
    categoryId: type === 'transfer' ? null : resolveCategoryId(db, type, input.categoryId),
    store: input.store?.trim() || null,
    note: input.note?.trim() || null,
  }
}

/**
 * Menyimpan transaksi baru.
 *
 * @param db database aplikasi.
 * @param input data transaksi.
 * @returns id transaksi; efek samping: menambah satu baris di `transactions`.
 * @throws `AppError` berkode validasi, atau `DB_WRITE_FAILED`.
 */
export async function createTransaction(db: AppDatabase, input: TransactionInput): Promise<number> {
  return runQuery('DB_WRITE_FAILED', () => {
    const values = { ...toColumnValues(db, input), createdAt: Date.now() }
    return db.insert(transactions).values(values).returning({ id: transactions.id }).get().id
  })
}

/**
 * Menyimpan transaksi baru beserta foto notanya. Foto yang sudah disalin dihapus lagi bila
 * barisnya gagal disimpan, agar tidak ada file yatim.
 *
 * @param db database aplikasi.
 * @param input data transaksi.
 * @param tempPhotoUri foto sementara hasil scan.
 * @returns id transaksi; efek samping: menulis file foto dan satu baris.
 * @throws `AppError` berkode validasi, `DB_WRITE_FAILED`, atau `UNKNOWN` (foto gagal disalin).
 */
export async function createTransactionWithPhoto(
  db: AppDatabase,
  input: TransactionInput,
  tempPhotoUri: string,
): Promise<number> {
  const photoFile = await keepPhoto(tempPhotoUri)
  try {
    return await createTransaction(db, { ...input, photoFile })
  } catch (error) {
    deletePhoto(photoFile)
    throw error
  }
}

/**
 * Memeriksa apakah sudah ada transaksi sejenis dengan nominal sama pada tanggal yang sama
 * (PRD F-04.7). Tanggal menurut zona waktu HP; biaya tidak ikut dibandingkan.
 *
 * @param db database aplikasi.
 * @param input transaksi yang akan disimpan.
 * @returns `true` bila ada. Tanpa efek samping.
 * @throws `AppError('DB_READ_FAILED')`.
 */
export async function findSameAmountOnDate(
  db: AppDatabase,
  { type, amount, occurredAt }: Pick<TransactionInput, 'type' | 'amount' | 'occurredAt'>,
): Promise<boolean> {
  const { from, to } = periodRange('day', occurredAt)
  return runQuery('DB_READ_FAILED', () => {
    const match = db
      .select({ id: transactions.id })
      .from(transactions)
      .where(
        and(
          eq(transactions.type, type),
          eq(transactions.amount, amount),
          between(transactions.occurredAt, from, to),
        ),
      )
      .limit(1)
      .get()
    return match !== undefined
  })
}

/**
 * Mengganti isi satu transaksi. Waktu dibuat tidak berubah; foto lama tetap bila
 * `input.photoFile` tidak diisi.
 *
 * @param db database aplikasi.
 * @param id transaksi yang diubah.
 * @param input isi baru secara lengkap.
 * @returns selesai bila tersimpan; efek samping: mengubah satu baris.
 * @throws `AppError` berkode validasi, atau `DB_WRITE_FAILED` (juga bila `id` tidak ada).
 */
export async function updateTransaction(
  db: AppDatabase,
  id: number,
  input: TransactionInput,
): Promise<void> {
  runQuery('DB_WRITE_FAILED', () => {
    const updated = db
      .update(transactions)
      .set(toColumnValues(db, input))
      .where(eq(transactions.id, id))
      .returning({ id: transactions.id })
      .all()
    // Tanpa ini layar mengira perubahan tersimpan padahal transaksinya sudah tidak ada.
    if (updated.length === 0) throw new AppError('DB_WRITE_FAILED')
  })
}

/**
 * Menghapus satu transaksi beserta foto notanya. Menghapus `id` yang sudah tidak ada bukan
 * error. Foto dihapus sesudah barisnya, agar gagal menghapus tidak menghilangkan foto.
 *
 * @param db database aplikasi.
 * @param id transaksi yang dihapus.
 * @returns selesai bila terhapus; efek samping: menghapus satu baris dan file fotonya.
 * @throws `AppError('DB_WRITE_FAILED')`.
 */
export async function deleteTransaction(db: AppDatabase, id: number): Promise<void> {
  const deleted = runQuery('DB_WRITE_FAILED', () =>
    db
      .delete(transactions)
      .where(eq(transactions.id, id))
      .returning({ photoFile: transactions.photoFile })
      .all(),
  )
  for (const { photoFile } of deleted) {
    if (photoFile) deletePhoto(photoFile)
  }
}

/**
 * Menyusun query baca transaksi yang digabung dengan nama kategori.
 *
 * @param db database aplikasi.
 * @returns query yang belum dijalankan.
 */
function selectWithCategory(db: AppDatabase) {
  return (
    db
      .select({
        ...getTableColumns(transactions),
        categoryName: categories.name,
        categorySystemKey: categories.systemKey,
        categoryIconKey: categories.iconKey,
      })
      .from(transactions)
      // Left join karena pindah uang tidak punya kategori tetapi tetap harus tampil.
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
  )
}

/**
 * Menolak rentang terbalik atau tidak berupa angka, agar kesalahan pemanggil tidak terbaca
 * sebagai "tidak ada transaksi".
 *
 * @param range rentang inklusif; `from` sama dengan `to` sah.
 * @returns tanpa nilai.
 * @throws `AppError('RANGE_INVALID')`.
 */
export function assertValidRange({ from, to }: Range): void {
  // Ditulis sebagai negasi agar `NaN`, yang selalu gagal dibandingkan, ikut tertolak.
  if (!(from <= to)) throw new AppError('RANGE_INVALID')
}

/**
 * Menyusun query daftar transaksi, terbaru dulu. Diekspor agar layar bisa memantaunya
 * lewat `useCoalescedQuery`.
 *
 * @param db database aplikasi.
 * @param range rentang waktu inklusif; tanpa ini semua transaksi.
 * @returns query yang belum dijalankan.
 * @throws `AppError('RANGE_INVALID')`.
 */
export function selectTransactionList(db: AppDatabase, range?: Range) {
  if (range) assertValidRange(range)
  return (
    selectWithCategory(db)
      .where(range && between(transactions.occurredAt, range.from, range.to))
      // `id` sebagai penentu urutan bila waktunya persis sama.
      .orderBy(desc(transactions.occurredAt), desc(transactions.id))
  )
}

/**
 * Menyusun query ringan penanda perubahan tabel transaksi, untuk dipantau `useCoalescedQuery` oleh
 * layar yang angkanya dihitung lewat service (misalnya total per periode).
 *
 * @param db database aplikasi.
 * @returns query yang belum dijalankan, paling banyak satu baris.
 */
export function selectTransactionChanges(db: AppDatabase) {
  return db.select({ id: transactions.id }).from(transactions).limit(1)
}

/**
 * Mengambil daftar transaksi, terbaru dulu.
 *
 * @param db database aplikasi.
 * @param range rentang waktu inklusif; tanpa ini semua transaksi.
 * @returns daftar transaksi dengan nama kategori.
 * @throws `AppError('RANGE_INVALID')` atau `AppError('DB_READ_FAILED')`.
 */
export async function listTransactions(
  db: AppDatabase,
  range?: Range,
): Promise<TransactionWithCategory[]> {
  return runQuery('DB_READ_FAILED', () => selectTransactionList(db, range).all())
}

/**
 * Menyusun query satu transaksi. Diekspor agar layar detail bisa memantaunya lewat
 * `useLiveQuery`.
 *
 * @param db database aplikasi.
 * @param id transaksi yang dicari.
 * @returns query yang belum dijalankan.
 */
export function selectTransaction(db: AppDatabase, id: number) {
  return selectWithCategory(db).where(eq(transactions.id, id))
}

/**
 * Mengambil satu transaksi.
 *
 * @param db database aplikasi.
 * @param id transaksi yang dicari.
 * @returns transaksi dengan nama kategori, atau `null` bila tidak ada.
 * @throws `AppError('DB_READ_FAILED')`.
 */
export async function getTransaction(
  db: AppDatabase,
  id: number,
): Promise<TransactionWithCategory | null> {
  return runQuery('DB_READ_FAILED', () => selectTransaction(db, id).get() ?? null)
}
