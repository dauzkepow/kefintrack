/** Test total dan rincian kategori memakai SQLite di memori dengan migrasi asli. */
import Database from 'better-sqlite3'
import { and, eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'

import { categories } from '@/db/schema'
import { seedDefaultCategories } from '@/db/seed'
import type { AppDatabase } from '@/db/types'
import type { CategoryType } from '@/lib/category-types'
import { periodRange } from '@/lib/period'
import type { TransactionInput } from '@/lib/transaction-types'
import { deleteCategory, renameCategory } from '@/services/categories'
import { getCategoryBreakdown, getTotals } from '@/services/summary'
import { createTransaction } from '@/services/transactions'

const NOW = new Date(2027, 0, 15, 12).getTime()
const MARCH = periodRange('month', new Date(2026, 2, 10).getTime())

let sqlite: Database
let db: AppDatabase

beforeEach(() => {
  jest.useFakeTimers({ now: NOW })
  sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  const connection = drizzle(sqlite)
  migrate(connection, { migrationsFolder: 'drizzle' })
  db = connection
  seedDefaultCategories(db)
})

afterEach(() => {
  jest.useRealTimers()
  sqlite.close()
})

/**
 * Menyimpan satu transaksi di bulan Maret 2026, kecuali `occurredAt` diisi.
 *
 * @param change isian yang berbeda dari bawaan.
 * @returns id transaksi.
 */
function add(change: Partial<TransactionInput>): Promise<number> {
  return createTransaction(db, {
    type: 'expense',
    amount: 1_000,
    occurredAt: MARCH.from + 1,
    source: 'manual',
    ...change,
  })
}

/**
 * Mencari id kategori bawaan.
 *
 * @param type jenis kategori.
 * @param name nama kategori.
 * @returns id kategori.
 */
function findCategoryId(type: CategoryType, name: string): number {
  return db
    .select()
    .from(categories)
    .where(and(eq(categories.type, type), eq(categories.name, name)))
    .get()!.id
}

/** Menjumlahkan `total` semua baris rincian. */
const sumOf = (rows: { total: number }[]) => rows.reduce((sum, row) => sum + row.total, 0)

/** Mengisi satu contoh lengkap: semua jenis, dengan dan tanpa biaya. */
async function addMixedMonth(): Promise<void> {
  const food = findCategoryId('expense', 'Makan dan minum')
  const admin = findCategoryId('expense', 'Biaya admin')
  await add({ type: 'income', amount: 5_000_000, categoryId: findCategoryId('income', 'Gaji') })
  await add({ type: 'income', amount: 250_000 })
  await add({ amount: 40_000, categoryId: food })
  await add({ amount: 10_000, categoryId: food, fee: 1_000 })
  await add({ amount: 3_000, categoryId: admin })
  await add({ type: 'transfer', amount: 200_000, fee: 6_500 })
  await add({ type: 'transfer', amount: 100_000 })
}

it('memisahkan pindah uang dan menghitung biaya sebagai pengeluaran', async () => {
  await addMixedMonth()

  expect(await getTotals(db, MARCH)).toEqual({
    income: 5_250_000,
    expense: 40_000 + 10_000 + 1_000 + 3_000 + 6_500,
    transfer: 300_000,
  })
})

it('memasukkan semua biaya ke "Biaya admin", terurut terbesar dulu dan berjumlah 100%', async () => {
  await addMixedMonth()

  expect(await getCategoryBreakdown(db, MARCH, 'expense')).toEqual([
    {
      categoryId: findCategoryId('expense', 'Makan dan minum'),
      name: 'Makan dan minum',
      total: 50_000,
      percent: 83,
    },
    {
      categoryId: findCategoryId('expense', 'Biaya admin'),
      name: 'Biaya admin',
      total: 10_500,
      percent: 17,
    },
  ])
})

it.each<CategoryType>(['expense', 'income'])('rincian %s sama dengan total', async (type) => {
  await addMixedMonth()

  const rows = await getCategoryBreakdown(db, MARCH, type)

  expect(sumOf(rows)).toBe((await getTotals(db, MARCH))[type])
})

it('menghitung tepat di kedua batas dan mengabaikan 1 ms di luarnya', async () => {
  await add({ amount: 1, occurredAt: MARCH.from - 1 })
  await add({ amount: 10, occurredAt: MARCH.from, fee: 2 })
  await add({ amount: 100, occurredAt: MARCH.to })
  await add({ amount: 1_000, occurredAt: MARCH.to + 1, fee: 5 })

  expect((await getTotals(db, MARCH)).expense).toBe(112)
  expect(sumOf(await getCategoryBreakdown(db, MARCH, 'expense'))).toBe(112)
})

it('memberi nol dan rincian kosong untuk periode tanpa transaksi', async () => {
  expect(await getTotals(db, MARCH)).toEqual({ income: 0, expense: 0, transfer: 0 })
  expect(await getCategoryBreakdown(db, MARCH, 'expense')).toEqual([])
  expect(await getCategoryBreakdown(db, MARCH, 'income')).toEqual([])
})

it('tidak membuat baris untuk pindah uang tanpa biaya', async () => {
  await add({ type: 'transfer', amount: 50_000 })

  expect(await getCategoryBreakdown(db, MARCH, 'expense')).toEqual([])
})

it('membagi persen agar tetap 100 saat tiga kategori sama besar', async () => {
  for (const name of ['Belanja', 'Tagihan', 'Kesehatan']) {
    await add({ categoryId: findCategoryId('expense', name) })
  }

  const rows = await getCategoryBreakdown(db, MARCH, 'expense')

  expect(rows.map(({ name, percent }) => [name, percent])).toEqual([
    ['Belanja', 34],
    ['Tagihan', 33],
    ['Kesehatan', 33],
  ])
})

it('mengikuti nama "Biaya admin" yang diganti dan kategori yang dihapus', async () => {
  const shopping = findCategoryId('expense', 'Belanja')
  await add({ categoryId: shopping, fee: 500 })
  await renameCategory(db, findCategoryId('expense', 'Biaya admin'), 'Potongan bank')
  await deleteCategory(db, shopping)

  expect(await getCategoryBreakdown(db, MARCH, 'expense')).toMatchObject([
    { name: 'Lainnya', total: 1_000 },
    { name: 'Potongan bank', total: 500 },
  ])
})

it('menolak rentang terbalik', async () => {
  const reversed = { from: MARCH.to, to: MARCH.from }
  const rejected = { code: 'RANGE_INVALID' }

  await expect(getTotals(db, reversed)).rejects.toMatchObject(rejected)
  await expect(getCategoryBreakdown(db, reversed, 'expense')).rejects.toMatchObject(rejected)
})

it('melaporkan gagal baca, bukan angka nol', async () => {
  sqlite.close()
  const failed = { code: 'DB_READ_FAILED' }

  await expect(getTotals(db, MARCH)).rejects.toMatchObject(failed)
  await expect(getCategoryBreakdown(db, MARCH, 'income')).rejects.toMatchObject(failed)
})
