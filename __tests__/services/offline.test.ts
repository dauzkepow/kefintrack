/** Test catat, ubah, dan hapus tanpa internet (PRD F-01.11). */
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'

import { seedDefaultCategories } from '@/db/seed'
import type { AppDatabase } from '@/db/types'
import type { TransactionInput } from '@/lib/transaction-types'
import { createCategory, deleteCategory, renameCategory } from '@/services/categories'
import {
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} from '@/services/transactions'

const expense: TransactionInput = {
  type: 'expense',
  amount: 25_000,
  occurredAt: 1_000,
  source: 'manual',
}

const realFetch = global.fetch
const realRequest = global.XMLHttpRequest
/** Pengganti jaringan yang selalu gagal, seperti HP dalam mode pesawat. */
const offlineNetwork = jest.fn(() => {
  throw new Error('Network request failed')
})

let sqlite: Database
let db: AppDatabase

beforeEach(() => {
  offlineNetwork.mockClear()
  global.fetch = offlineNetwork as unknown as typeof fetch
  global.XMLHttpRequest = offlineNetwork as unknown as typeof XMLHttpRequest
  sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  const connection = drizzle(sqlite)
  migrate(connection, { migrationsFolder: 'drizzle' })
  db = connection
  seedDefaultCategories(db)
})

afterEach(() => {
  global.fetch = realFetch
  global.XMLHttpRequest = realRequest
  sqlite.close()
})

it('mencatat, mengubah, dan menghapus transaksi tanpa menyentuh jaringan', async () => {
  const id = await createTransaction(db, expense)
  await updateTransaction(db, id, { ...expense, amount: 30_000 })
  expect(await listTransactions(db)).toEqual([expect.objectContaining({ id, amount: 30_000 })])

  await deleteTransaction(db, id)

  expect(await listTransactions(db)).toEqual([])
  expect(offlineNetwork).not.toHaveBeenCalled()
})

it('mengelola kategori tanpa menyentuh jaringan', async () => {
  const categoryId = await createCategory(db, 'expense', 'Jajan')
  await renameCategory(db, categoryId, 'Camilan')
  await createTransaction(db, { ...expense, categoryId })

  await deleteCategory(db, categoryId)

  expect((await listTransactions(db))[0].categoryName).toBe('Lainnya')
  expect(offlineNetwork).not.toHaveBeenCalled()
})
