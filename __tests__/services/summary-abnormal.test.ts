/** Kasus tidak normal total dan rincian dashboard (F-02.4, F-02.5). */
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'

import { seedDefaultCategories } from '@/db/seed'
import type { AppDatabase } from '@/db/types'
import { getCategoryBreakdown, getTotals } from '@/services/summary'
import { createTransaction } from '@/services/transactions'

const NOW = new Date(2026, 11, 29, 14, 5).getTime()
const ALL = { from: 0, to: NOW }

let sqlite: Database
let db: AppDatabase

beforeEach(() => {
  jest.useFakeTimers({ now: NOW })
  sqlite = new Database(':memory:')
  const connection = drizzle(sqlite)
  migrate(connection, { migrationsFolder: 'drizzle' })
  db = connection
  seedDefaultCategories(db)
})

afterEach(() => {
  jest.useRealTimers()
  sqlite.close()
})

it.each([
  ['terbalik', { from: 2, to: 1 }],
  ['bukan angka', { from: NaN, to: 1 }],
])('rentang %s ditolak, bukan dianggap kosong', async (_, range) => {
  await expect(getTotals(db, range)).rejects.toMatchObject({ code: 'RANGE_INVALID' })
  await expect(getCategoryBreakdown(db, range, 'expense')).rejects.toMatchObject({
    code: 'RANGE_INVALID',
  })
})

it('database tidak bisa dibaca melempar DB_READ_FAILED, bukan nol', async () => {
  sqlite.close()

  await expect(getTotals(db, ALL)).rejects.toMatchObject({ code: 'DB_READ_FAILED' })
  await expect(getCategoryBreakdown(db, ALL, 'income')).rejects.toMatchObject({
    code: 'DB_READ_FAILED',
  })
})

it('pindah uang tanpa biaya tidak muncul di rincian', async () => {
  await createTransaction(db, {
    type: 'transfer',
    amount: 50_000,
    occurredAt: NOW,
    source: 'manual',
  })

  await expect(getCategoryBreakdown(db, ALL, 'expense')).resolves.toEqual([])
  await expect(getTotals(db, ALL)).resolves.toEqual({ income: 0, expense: 0, transfer: 50_000 })
})
