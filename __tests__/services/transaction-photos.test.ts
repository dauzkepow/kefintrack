/**
 * Test foto nota pada transaksi (F-04.2, F-04.7): tidak ada file yatim, foto ikut terhapus, dan
 * pemeriksaan transaksi ganda. Service foto ditiru dengan daftar file di memori.
 */
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'

import { seedDefaultCategories } from '@/db/seed'
import type { AppDatabase } from '@/db/types'
import type { TransactionInput } from '@/lib/transaction-types'
import { keepPhoto } from '@/services/photos'
import {
  createTransaction,
  createTransactionWithPhoto,
  deleteTransaction,
  findSameAmountOnDate,
  listTransactions,
} from '@/services/transactions'

const mockPhotos = new Set<string>()

jest.mock('@/services/photos', () => ({
  keepPhoto: jest.fn(async () => {
    mockPhotos.add('nota.jpg')
    return 'nota.jpg'
  }),
  deletePhoto: (photoFile: string) => mockPhotos.delete(photoFile),
}))

const NOON = new Date(2026, 11, 28, 12, 0).getTime()
const expense: TransactionInput = {
  type: 'expense',
  amount: 52_000,
  occurredAt: NOON,
  source: 'scan',
}

let sqlite: Database
let db: AppDatabase

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 30) })
  mockPhotos.clear()
  sqlite = new Database(':memory:')
  const connection = drizzle(sqlite)
  migrate(connection, { migrationsFolder: 'drizzle' })
  seedDefaultCategories(connection)
  db = connection
})

afterEach(() => {
  sqlite.close()
  jest.useRealTimers()
})

it('menyimpan nama file foto bersama transaksinya', async () => {
  await createTransactionWithPhoto(db, expense, 'sementara.jpg')

  await expect(listTransactions(db)).resolves.toMatchObject([{ photoFile: 'nota.jpg' }])
  expect([...mockPhotos]).toEqual(['nota.jpg'])
})

it('tidak meninggalkan foto bila input ditolak', async () => {
  await expect(
    createTransactionWithPhoto(db, { ...expense, amount: 0 }, 'sementara.jpg'),
  ).rejects.toMatchObject({ code: 'AMOUNT_REQUIRED' })

  expect(mockPhotos.size).toBe(0)
})

it('tidak meninggalkan foto bila database gagal menulis', async () => {
  sqlite.exec(
    "CREATE TRIGGER block BEFORE INSERT ON transactions BEGIN SELECT RAISE(ABORT, 'x'); END",
  )

  await expect(createTransactionWithPhoto(db, expense, 'sementara.jpg')).rejects.toMatchObject({
    code: 'DB_WRITE_FAILED',
  })

  expect(mockPhotos.size).toBe(0)
})

it('tidak menulis transaksi bila foto gagal disalin', async () => {
  jest.mocked(keepPhoto).mockRejectedValueOnce(new Error('penuh'))

  await expect(createTransactionWithPhoto(db, expense, 'sementara.jpg')).rejects.toThrow()

  await expect(listTransactions(db)).resolves.toHaveLength(0)
})

it('menghapus foto bersama transaksinya', async () => {
  const id = await createTransactionWithPhoto(db, expense, 'sementara.jpg')

  await deleteTransaction(db, id)

  expect(mockPhotos.size).toBe(0)
  await expect(listTransactions(db)).resolves.toHaveLength(0)
})

it('mempertahankan foto bila transaksinya gagal dihapus', async () => {
  const id = await createTransactionWithPhoto(db, expense, 'sementara.jpg')
  sqlite.exec(
    "CREATE TRIGGER block BEFORE DELETE ON transactions BEGIN SELECT RAISE(ABORT, 'x'); END",
  )

  await expect(deleteTransaction(db, id)).rejects.toMatchObject({ code: 'DB_WRITE_FAILED' })

  expect([...mockPhotos]).toEqual(['nota.jpg'])
})

it.each([
  ['awal hari yang sama', { occurredAt: new Date(2026, 11, 28, 0, 0).getTime() }, true],
  ['akhir hari yang sama', { occurredAt: new Date(2026, 11, 28, 23, 59, 59, 999).getTime() }, true],
  ['hari sebelumnya', { occurredAt: new Date(2026, 11, 27, 23, 59).getTime() }, false],
  ['hari sesudahnya', { occurredAt: new Date(2026, 11, 29, 0, 0).getTime() }, false],
  ['nominal lain', { amount: 52_001 }, false],
  ['jenis lain', { type: 'income' as const }, false],
])('mencari transaksi ganda: %s', async (_name, change, isFound) => {
  // Biaya tidak ikut dibandingkan.
  await createTransaction(db, { ...expense, fee: 2_500 })

  await expect(findSameAmountOnDate(db, { ...expense, ...change })).resolves.toBe(isFound)
})
