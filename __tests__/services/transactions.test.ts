/** Test service transaksi memakai SQLite di memori dengan migrasi asli. */
import Database from 'better-sqlite3'
import { and, eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'

import { categories } from '@/db/schema'
import { seedDefaultCategories } from '@/db/seed'
import type { AppDatabase } from '@/db/types'
import type { CategoryType } from '@/lib/category-types'
import type { TransactionInput } from '@/lib/transaction-types'
import { MAX_AMOUNT } from '@/lib/validate-transaction'
import {
  createTransaction,
  deleteTransaction,
  getTransaction,
  listTransactions,
  updateTransaction,
} from '@/services/transactions'

const NOW = new Date('2026-12-28T12:00:00Z').getTime()

const expense: TransactionInput = {
  type: 'expense',
  amount: 25_000,
  occurredAt: NOW - 1_000,
  source: 'manual',
}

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
 * Mencari id kategori bawaan.
 *
 * @param type jenis kategori.
 * @param name nama kategori.
 * @returns id kategori.
 */
function findCategoryId(type: CategoryType, name: string): number {
  const found = db
    .select()
    .from(categories)
    .where(and(eq(categories.type, type), eq(categories.name, name)))
    .get()
  return found!.id
}

it('menyimpan pengeluaran dengan nilai bawaan lalu bisa dibaca', async () => {
  const id = await createTransaction(db, expense)

  expect(await getTransaction(db, id)).toEqual({
    id,
    type: 'expense',
    amount: 25_000,
    fee: 0,
    occurredAt: NOW - 1_000,
    categoryId: findCategoryId('expense', 'Lainnya'),
    categoryName: 'Lainnya',
    categorySystemKey: 'other',
    categoryIconKey: null,
    store: null,
    note: null,
    source: 'manual',
    photoFile: null,
    createdAt: NOW,
  })
})

it('memakai "Lainnya" milik pemasukan dan memaksa biaya pemasukan menjadi 0', async () => {
  const id = await createTransaction(db, { ...expense, type: 'income', fee: 2_500 })

  expect(await getTransaction(db, id)).toMatchObject({
    fee: 0,
    categoryId: findCategoryId('income', 'Lainnya'),
  })
})

it('menyimpan pindah uang tanpa kategori, dengan biaya, dan tetap tampil di daftar', async () => {
  const food = findCategoryId('expense', 'Makan dan minum')

  await createTransaction(db, { ...expense, type: 'transfer', fee: 6_500, categoryId: food })

  expect(await listTransactions(db)).toEqual([
    expect.objectContaining({
      type: 'transfer',
      fee: 6_500,
      categoryId: null,
      categoryName: null,
    }),
  ])
})

it('menyimpan kategori pilihan dan memangkas teks; teks kosong atau null menjadi null', async () => {
  const id = await createTransaction(db, {
    ...expense,
    categoryId: findCategoryId('expense', 'Belanja'),
    store: '  Warung  ',
    note: '   ',
  })
  const withNullStore = await createTransaction(db, {
    ...expense,
    store: null as unknown as string,
  })

  expect(await getTransaction(db, id)).toMatchObject({
    categoryName: 'Belanja',
    store: 'Warung',
    note: null,
  })
  expect(await getTransaction(db, withNullStore)).toMatchObject({ store: null })
})

it.each([
  ['nominal 0', { amount: 0 }, 'AMOUNT_REQUIRED'],
  ['nominal terlalu besar', { amount: MAX_AMOUNT + 1 }, 'AMOUNT_TOO_LARGE'],
  ['tanggal masa depan', { occurredAt: NOW + 1 }, 'DATE_IN_FUTURE'],
  ['biaya negatif', { fee: -1 }, 'UNKNOWN'],
])('menolak %s saat tambah dan ubah tanpa mengubah data', async (_case, change, code) => {
  const id = await createTransaction(db, expense)
  const before = await listTransactions(db)

  await expect(createTransaction(db, { ...expense, ...change })).rejects.toMatchObject({ code })
  await expect(updateTransaction(db, id, { ...expense, ...change })).rejects.toMatchObject({
    code,
  })
  expect(await listTransactions(db)).toEqual(before)
})

it('menolak kategori yang tidak ada atau beda jenis', async () => {
  for (const wrongId of [999, findCategoryId('income', 'Gaji')]) {
    await expect(createTransaction(db, { ...expense, categoryId: wrongId })).rejects.toMatchObject({
      code: 'UNKNOWN',
      field: 'categoryId',
    })
  }
  expect(await listTransactions(db)).toEqual([])
})

it('mengubah transaksi tanpa mengubah waktu dibuat dan tanpa melepas foto', async () => {
  const id = await createTransaction(db, {
    ...expense,
    note: 'lama',
    source: 'scan',
    photoFile: 'nota.jpg',
  })
  jest.setSystemTime(NOW + 60_000)

  await updateTransaction(db, id, { ...expense, type: 'transfer', amount: 100_000, source: 'scan' })

  expect(await getTransaction(db, id)).toMatchObject({
    type: 'transfer',
    amount: 100_000,
    categoryId: null,
    note: null,
    photoFile: 'nota.jpg',
    createdAt: NOW,
  })
})

it('melaporkan gagal tulis saat mengubah transaksi yang tidak ada', async () => {
  await expect(updateTransaction(db, 999, expense)).rejects.toMatchObject({
    code: 'DB_WRITE_FAILED',
  })
})

it('menghapus hanya transaksi yang dipilih', async () => {
  const removed = await createTransaction(db, expense)
  const kept = await createTransaction(db, expense)

  await deleteTransaction(db, removed)

  expect(await getTransaction(db, removed)).toBeNull()
  expect((await listTransactions(db)).map(({ id }) => id)).toEqual([kept])
})

it('mengurutkan dari yang terbaru dan menyaring rentang secara inklusif', async () => {
  const times = [NOW - 3_000, NOW - 1_000, NOW - 4_000, NOW - 2_000]
  for (const occurredAt of times) await createTransaction(db, { ...expense, occurredAt })

  const all = await listTransactions(db)
  const ranged = await listTransactions(db, { from: NOW - 3_000, to: NOW - 2_000 })

  expect(all.map(({ occurredAt }) => occurredAt)).toEqual([...times].sort((a, b) => b - a))
  expect(ranged.map(({ occurredAt }) => occurredAt)).toEqual([NOW - 2_000, NOW - 3_000])
})

it('mengurutkan id terbesar dulu bila waktunya persis sama', async () => {
  const first = await createTransaction(db, expense)
  const second = await createTransaction(db, expense)
  const third = await createTransaction(db, expense)
  // Index `occurred_at` yang dibaca mundur kebetulan sudah mengurutkan id dari besar ke kecil.
  // Index dibuang agar yang diuji benar-benar urutan di query.
  sqlite.exec('DROP INDEX transactions_occurred_at_index')

  const listed = await listTransactions(db)

  expect(listed.map(({ id }) => id)).toEqual([third, second, first])
})

it('melaporkan gagal tulis saat database menolak perubahan, data lama tetap', async () => {
  const id = await createTransaction(db, expense)
  const before = await getTransaction(db, id)
  // Trigger hanya menggagalkan UPDATE, sehingga bacaan sebelum penulisan tetap berjalan.
  sqlite.exec(
    "CREATE TRIGGER reject_update BEFORE UPDATE ON transactions BEGIN SELECT RAISE(ABORT, 'x'); END",
  )

  await expect(updateTransaction(db, id, { ...expense, amount: 1 })).rejects.toMatchObject({
    code: 'DB_WRITE_FAILED',
  })
  expect(await getTransaction(db, id)).toEqual(before)
})

it.each([['2'], [null], [1.5], [NaN], [true]])(
  'menolak categoryId %p yang bukan bilangan bulat saat tambah dan ubah',
  async (value) => {
    const id = await createTransaction(db, expense)
    const before = await listTransactions(db)
    const input = { ...expense, categoryId: value as unknown as number }
    const rejected = { code: 'UNKNOWN', field: 'categoryId' }

    await expect(createTransaction(db, input)).rejects.toMatchObject(rejected)
    await expect(updateTransaction(db, id, input)).rejects.toMatchObject(rejected)
    expect(await listTransactions(db)).toEqual(before)
  },
)

it.each([
  ['terbalik', { from: NOW, to: NOW - 1 }],
  ['berawal NaN', { from: NaN, to: NOW }],
  ['berakhir NaN', { from: 0, to: NaN }],
])('menolak rentang %s', async (_case, range) => {
  await expect(listTransactions(db, range)).rejects.toMatchObject({ code: 'RANGE_INVALID' })
})

it('menerima rentang yang awal dan akhirnya sama', async () => {
  const id = await createTransaction(db, expense)

  const listed = await listTransactions(db, { from: expense.occurredAt, to: expense.occurredAt })

  expect(listed.map((item) => item.id)).toEqual([id])
})

it('mengubah error database menjadi kode baca atau tulis', async () => {
  sqlite.close()

  await expect(listTransactions(db)).rejects.toMatchObject({ code: 'DB_READ_FAILED' })
  await expect(getTransaction(db, 1)).rejects.toMatchObject({ code: 'DB_READ_FAILED' })
  await expect(createTransaction(db, expense)).rejects.toMatchObject({ code: 'DB_WRITE_FAILED' })
  await expect(deleteTransaction(db, 1)).rejects.toMatchObject({ code: 'DB_WRITE_FAILED' })
})
