/** Test data uji: hanya jalan di varian dev, dan penghapusannya tidak menyentuh data asli. */
import Database from 'better-sqlite3'
import { eq, ne } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'

import { categories, settings, transactions } from '@/db/schema'
import { seedDefaultCategories } from '@/db/seed'
import {
  deleteSeedData,
  insertSeedData,
  isDevVariant,
  SEED_CATEGORY_NAME,
  SEED_COUNT,
  SEED_CREATED_AT,
} from '@/db/seed-dev'
import type { AppDatabase } from '@/db/types'
import { periodRange } from '@/lib/period'
import { validateTransaction } from '@/lib/validate-transaction'
import { createCategory, deleteCategory } from '@/services/categories'
import { addDevData, removeDevData } from '@/services/dev-data'
import { getCategoryBreakdown, getTotals } from '@/services/summary'
import { createTransaction, selectTransactionList } from '@/services/transactions'

const DEV_DIRECTORY = '/data/user/0/id.kefintrack.app.dev/files/SQLite'
const PRODUCTION_DIRECTORY = '/data/user/0/id.kefintrack.app/files/SQLite'
const mockSqlite: { directory?: string } = {}

jest.mock('expo-sqlite', () => ({
  get defaultDatabaseDirectory() {
    return mockSqlite.directory
  },
}))

// Menyisipkan 10.000 baris bisa melewati batas bawaan 5 detik di komputer yang sibuk.
jest.setTimeout(30000)

const NOW = new Date(2026, 11, 29, 14, 5).getTime()
const globals = globalThis as unknown as { __DEV__: boolean }

let sqlite: Database
let db: AppDatabase

beforeEach(() => {
  jest.useFakeTimers({ now: NOW })
  mockSqlite.directory = DEV_DIRECTORY
  globals.__DEV__ = true
  sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  const connection = drizzle(sqlite)
  migrate(connection, { migrationsFolder: 'drizzle' })
  db = connection
  seedDefaultCategories(db)
})

afterEach(() => {
  globals.__DEV__ = true
  jest.useRealTimers()
  sqlite.close()
})

/** Menyimpan satu transaksi asli. */
const addReal = (categoryId?: number) =>
  createTransaction(db, {
    type: 'expense',
    amount: 12_345,
    occurredAt: NOW,
    source: 'manual',
    store: 'Data uji',
    categoryId,
  })

/** Semua baris yang bukan data uji. */
const realRows = () =>
  db.select().from(transactions).where(ne(transactions.createdAt, SEED_CREATED_AT)).all()

const allRows = () => db.select().from(transactions).all()
const findSeedCategory = () =>
  db.select().from(categories).where(eq(categories.name, SEED_CATEGORY_NAME)).get()

describe('penjaga varian', () => {
  it.each([
    ['build release', false, DEV_DIRECTORY],
    ['build release harian', false, PRODUCTION_DIRECTORY],
    ['build debug beridentitas harian', true, PRODUCTION_DIRECTORY],
    ['folder database tidak diketahui', true, undefined],
  ])('%s: tidak menambah maupun menghapus apa pun', async (_, isDebug, directory) => {
    insertSeedData(db)
    await addReal()
    const before = allRows().length
    globals.__DEV__ = isDebug
    mockSqlite.directory = directory

    expect(isDevVariant()).toBe(false)
    expect(() => insertSeedData(db)).toThrow('UNKNOWN')
    expect(() => deleteSeedData(db)).toThrow('UNKNOWN')
    await expect(addDevData(db)).rejects.toMatchObject({ code: 'UNKNOWN' })
    await expect(removeDevData(db)).rejects.toMatchObject({ code: 'UNKNOWN' })
    expect(allRows()).toHaveLength(before)
  })
})

it('menambah 10.000 baris sah ke data yang ada, separuhnya pengeluaran di "Data uji"', async () => {
  await addReal()

  expect(insertSeedData(db)).toBe(SEED_COUNT)

  const rows = allRows()
  expect(rows).toHaveLength(SEED_COUNT + 1)
  const invalid = rows.filter((row) =>
    validateTransaction(
      {
        ...row,
        categoryId: row.categoryId ?? undefined,
        store: row.store ?? undefined,
        note: row.note ?? undefined,
        photoFile: row.photoFile ?? undefined,
      },
      NOW,
    ),
  )
  expect(invalid).toEqual([])
  const seedId = findSeedCategory()!.id
  expect(rows.filter((row) => row.categoryId === seedId).length).toBeGreaterThan(4_000)
})

it('rincian sama dengan total pada 10.000 baris', async () => {
  insertSeedData(db)
  const year = periodRange('year', NOW)

  const totals = await getTotals(db, year)

  for (const type of ['expense', 'income'] as const) {
    const rows = await getCategoryBreakdown(db, year, type)
    expect(rows.reduce((sum, row) => sum + row.total, 0)).toBe(totals[type])
    expect(rows.reduce((sum, row) => sum + row.percent, 0)).toBe(100)
  }
})

it('menghapus hanya data uji; data asli dan pengaturannya utuh', async () => {
  await addReal()
  await addReal(await createCategory(db, 'expense', 'Hobi'))
  const before = realRows()
  insertSeedData(db)
  insertSeedData(db)

  expect(deleteSeedData(db)).toBe(2 * SEED_COUNT)

  expect(allRows()).toEqual(before)
  expect(findSeedCategory()).toBeUndefined()
  expect(db.select().from(settings).all()).toEqual([])
})

it('kategori "Data uji" dipertahankan bila dipakai transaksi asli', async () => {
  insertSeedData(db)
  const seedId = findSeedCategory()!.id
  await addReal(seedId)

  deleteSeedData(db)

  expect(findSeedCategory()?.id).toBe(seedId)
  expect(allRows()).toHaveLength(1)
})

it('kategori "Data uji" buatan sendiri tidak ikut terhapus', async () => {
  const ownId = await createCategory(db, 'expense', SEED_CATEGORY_NAME)
  insertSeedData(db)

  deleteSeedData(db)

  expect(findSeedCategory()?.id).toBe(ownId)
})

it('kategori data uji yang sudah diganti nama tidak ikut terhapus', async () => {
  insertSeedData(db)
  const seedId = findSeedCategory()!.id
  db.update(categories)
    .set({ name: 'Liburan', nameKey: 'liburan' })
    .where(eq(categories.id, seedId))
    .run()

  expect(deleteSeedData(db)).toBe(SEED_COUNT)

  expect(db.select().from(categories).where(eq(categories.id, seedId)).get()?.name).toBe('Liburan')
  expect(db.select().from(settings).all()).toEqual([])
})

it('data uji tetap bisa dihapus sesudah kategorinya dihapus (uji task 64)', async () => {
  await addReal()
  insertSeedData(db)
  await deleteCategory(db, findSeedCategory()!.id)

  expect(deleteSeedData(db)).toBe(SEED_COUNT)
  expect(allRows()).toHaveLength(1)
})

it('gagal di tengah membatalkan seluruh penambahan', async () => {
  sqlite.exec(
    `CREATE TRIGGER fail BEFORE INSERT ON transactions
     WHEN (SELECT count(*) FROM transactions) >= 700
     BEGIN SELECT RAISE(ABORT, 'gagal buatan'); END`,
  )

  await expect(addDevData(db)).rejects.toMatchObject({ code: 'DB_WRITE_FAILED' })

  expect(allRows()).toEqual([])
  expect(findSeedCategory()).toBeUndefined()
})

it('daftar memakai indeks occurred_at untuk urutan dan rentang', () => {
  const planOf = (query: { toSQL: () => { sql: string; params: unknown[] } }) => {
    const { sql, params } = query.toSQL()
    // Deklarasi tipe proyek hanya memuat sebagian API better-sqlite3.
    const raw = sqlite as unknown as {
      prepare: (text: string) => { all: (...values: unknown[]) => { detail: string }[] }
    }
    const steps = raw.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...params)
    return steps.map((step) => step.detail).join('; ')
  }

  expect(planOf(selectTransactionList(db))).toContain('transactions_occurred_at_index')
  expect(planOf(selectTransactionList(db))).not.toContain('TEMP B-TREE')
  expect(planOf(selectTransactionList(db, periodRange('month', NOW)))).toContain(
    'SEARCH transactions USING INDEX transactions_occurred_at_index',
  )
})
