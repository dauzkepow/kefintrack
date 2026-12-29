/**
 * Total dan rincian kategori per rentang waktu (API.md bagian 3). Satu-satunya tempat
 * menghitung total, agar Beranda, export, dan chatbot tidak beda angka.
 */
import { and, between, eq, inArray, sql } from 'drizzle-orm'

import { categories, transactions } from '@/db/schema'
import type { AppDatabase } from '@/db/types'
import type { CategoryType } from '@/lib/category-types'
import { AppError } from '@/lib/errors'
import type { Range } from '@/lib/range'
import type { TransactionType } from '@/lib/transaction-types'
import { runQuery } from '@/services/run-query'
import { assertValidRange } from '@/services/transactions'

/** Total rupiah satu rentang. `transfer` hanya nominalnya; biayanya masuk `expense`. */
export type Totals = { income: number; expense: number; transfer: number }

/** Satu baris rincian kategori. `percent` bilangan bulat; seluruh baris berjumlah 100. */
export type CategoryTotal = { categoryId: number; name: string; total: number; percent: number }

/** Total satu kategori sebelum persentasenya dihitung. */
type CategoryAmount = Omit<CategoryTotal, 'percent'>

// Pemasukan tidak punya biaya; biaya pindah uang tetap pengeluaran (F-01.6).
const TYPES_WITH_FEE: TransactionType[] = ['expense', 'transfer']

// `total()` SQLite mengembalikan 0, bukan NULL, bila tidak ada baris.
const sumOfAmount = sql<number>`total(${transactions.amount})`
const sumOfFee = sql<number>`total(${transactions.fee})`

/**
 * Menjumlahkan nominal dan biaya per jenis transaksi.
 *
 * @param db database aplikasi.
 * @param range rentang inklusif.
 * @returns `Totals`; semua 0 bila tidak ada transaksi.
 */
function sumByType(db: AppDatabase, range: Range): Totals {
  const rows = db
    .select({ type: transactions.type, amount: sumOfAmount, fee: sumOfFee })
    .from(transactions)
    .where(between(transactions.occurredAt, range.from, range.to))
    .groupBy(transactions.type)
    .all()

  const totals: Totals = { income: 0, expense: 0, transfer: 0 }
  for (const { type, amount, fee } of rows) {
    totals[type] += amount
    if (TYPES_WITH_FEE.includes(type)) totals.expense += fee
  }
  return totals
}

/**
 * Mengambil total pemasukan, pengeluaran, dan pindah uang satu rentang.
 *
 * @param db database aplikasi.
 * @param range rentang inklusif.
 * @returns `Totals`. Tanpa efek samping.
 * @throws `AppError('RANGE_INVALID')` atau `AppError('DB_READ_FAILED')`.
 */
export async function getTotals(db: AppDatabase, range: Range): Promise<Totals> {
  return runQuery('DB_READ_FAILED', () => {
    assertValidRange(range)
    return sumByType(db, range)
  })
}

/**
 * Menjumlahkan nominal per kategori untuk satu jenis transaksi, tanpa biaya.
 *
 * @param db database aplikasi.
 * @param range rentang inklusif.
 * @param type jenis transaksi.
 * @returns satu baris per kategori yang punya transaksi.
 */
function sumByCategory(db: AppDatabase, range: Range, type: CategoryType): CategoryAmount[] {
  return db
    .select({ categoryId: categories.id, name: categories.name, total: sumOfAmount })
    .from(transactions)
    .innerJoin(categories, eq(transactions.categoryId, categories.id))
    .where(and(eq(transactions.type, type), between(transactions.occurredAt, range.from, range.to)))
    .groupBy(categories.id)
    .all()
}

/**
 * Menambahkan seluruh biaya rentang itu ke baris "Biaya admin" (ARCHITECTURE bagian 4).
 *
 * @param db database aplikasi.
 * @param range rentang inklusif.
 * @param rows rincian nominal pengeluaran.
 * @returns rincian baru; `rows` tidak diubah.
 * @throws `AppError('DB_READ_FAILED')` bila kategori "Biaya admin" tidak ada.
 */
function withFees(db: AppDatabase, range: Range, rows: CategoryAmount[]): CategoryAmount[] {
  const fees = db
    .select({ total: sumOfFee })
    .from(transactions)
    .where(
      and(
        inArray(transactions.type, TYPES_WITH_FEE),
        between(transactions.occurredAt, range.from, range.to),
      ),
    )
    .get()!.total
  if (fees === 0) return rows

  const admin = db
    .select({ categoryId: categories.id, name: categories.name })
    .from(categories)
    .where(eq(categories.systemKey, 'admin_fee'))
    .get()
  if (!admin) throw new AppError('DB_READ_FAILED')

  const own = rows.find((row) => row.categoryId === admin.categoryId)
  const others = rows.filter((row) => row !== own)
  return [...others, { ...admin, total: (own?.total ?? 0) + fees }]
}

/**
 * Memberi persen bulat yang jumlahnya tepat 100 (metode sisa terbesar), agar daftar tidak
 * berjumlah 99% atau 101% akibat pembulatan per baris.
 *
 * @param rows rincian dengan `total` di atas 0.
 * @returns baris beserta `percent`, urutan sama. Tanpa efek samping.
 */
function withPercents(rows: CategoryAmount[]): CategoryTotal[] {
  const grandTotal = rows.reduce((sum, row) => sum + row.total, 0)
  const shares = rows.map((row) => ({
    ...row,
    percent: Math.floor((row.total * 100) / grandTotal),
    remainder: (row.total * 100) % grandTotal,
  }))
  const leftover = 100 - shares.reduce((sum, share) => sum + share.percent, 0)
  const roundedUp = new Set(
    [...shares].sort((a, b) => b.remainder - a.remainder).slice(0, leftover),
  )
  return shares.map((share) => {
    const { remainder, ...row } = share
    return { ...row, percent: row.percent + (roundedUp.has(share) ? 1 : 0) }
  })
}

/**
 * Mengambil rincian per kategori, terbesar dulu. Jumlah `total` semua baris sama dengan total
 * jenis itu dari `getTotals` (F-02.3). Pindah uang hanya menyumbang biayanya.
 *
 * @param db database aplikasi.
 * @param range rentang inklusif.
 * @param type `'expense'` atau `'income'`.
 * @returns rincian; kosong bila tidak ada uang pada jenis itu. Tanpa efek samping.
 * @throws `AppError('RANGE_INVALID')` atau `AppError('DB_READ_FAILED')`.
 */
export async function getCategoryBreakdown(
  db: AppDatabase,
  range: Range,
  type: CategoryType,
): Promise<CategoryTotal[]> {
  return runQuery('DB_READ_FAILED', () => {
    assertValidRange(range)
    const amounts = sumByCategory(db, range, type)
    const rows = type === 'expense' ? withFees(db, range, amounts) : amounts
    // `categoryId` sebagai penentu agar urutan dan warna grafik tidak berubah-ubah saat seri.
    rows.sort((a, b) => b.total - a.total || a.categoryId - b.categoryId)
    return withPercents(rows)
  })
}
