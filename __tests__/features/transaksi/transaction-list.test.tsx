/** Test daftar transaksi: `useLiveQuery` asli di atas SQLite memori. */
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { router } from 'expo-router'

import { SKELETON_DELAY } from '@/constants/layout'
import { seedDefaultCategories } from '@/db/seed'
import type { AppDatabase } from '@/db/types'
import { TransactionList } from '@/features/transaksi/transaction-list'
import type { TransactionInput } from '@/lib/transaction-types'
import { createCategory, deleteCategory, renameCategory } from '@/services/categories'
import { CHANGE_QUIET_MS } from '@/services/table-changes'
import { createTransaction, deleteTransaction, updateTransaction } from '@/services/transactions'

const mockDatabase: { current?: AppDatabase } = {}
const mockListeners = new Set<(event: { tableName: string }) => void>()

jest.mock('@/db/client', () => ({ getDatabase: () => mockDatabase.current }))
// Pengganti pendengar perubahan expo-sqlite; test yang memanggilnya setelah menulis.
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: (listener: (event: { tableName: string }) => void) => {
    mockListeners.add(listener)
    return { remove: () => mockListeners.delete(listener) }
  },
}))
jest.mock('expo-router', () => ({ router: { push: jest.fn(), navigate: jest.fn() } }))

const NOW = new Date(2026, 11, 28, 14, 5).getTime()
const DAY = 24 * 60 * 60 * 1000

const expense: TransactionInput = {
  type: 'expense',
  amount: 25_000,
  occurredAt: NOW,
  source: 'manual',
}

let sqlite: Database
let db: AppDatabase

beforeEach(() => {
  jest.useFakeTimers({ now: NOW })
  mockListeners.clear()
  sqlite = new Database(':memory:')
  const connection = drizzle(sqlite)
  migrate(connection, { migrationsFolder: 'drizzle' })
  db = connection
  mockDatabase.current = db
  seedDefaultCategories(db)
})

afterEach(() => {
  jest.useRealTimers()
  sqlite.close()
})

/** Memberi tahu pendengar bahwa satu tabel berubah. */
async function notifyChange(tableName = 'transactions') {
  await act(async () => {
    mockListeners.forEach((listener) => listener({ tableName }))
    await jest.advanceTimersByTimeAsync(CHANGE_QUIET_MS)
  })
}

it('menampilkan "Belum ada transaksi" dan tombol Tambah yang membuka form', async () => {
  await render(<TransactionList />)

  expect(await screen.findByText('Belum ada transaksi')).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('button', { name: 'Tambah' }))

  expect(router.navigate).toHaveBeenCalledWith('/transaksi-form')
})

it('mengelompokkan per hari dan menulis judul, rincian, serta jumlah tiap jenis', async () => {
  await createTransaction(db, { ...expense, store: 'Toko Contoh' })
  await createTransaction(db, {
    ...expense,
    type: 'transfer',
    amount: 500_000,
    fee: 2_500,
    note: 'Tarik tunai',
    occurredAt: NOW - 60_000,
  })
  await createTransaction(db, {
    ...expense,
    type: 'income',
    amount: 7_500_000,
    occurredAt: NOW - DAY,
  })

  await render(<TransactionList />)

  expect(await screen.findByText('Hari ini')).toBeOnTheScreen()
  expect(screen.getByText('Kemarin')).toBeOnTheScreen()
  expect(screen.getByText('Toko Contoh')).toBeOnTheScreen()
  // Pengeluaran hari ini dan pemasukan kemarin sama-sama "Lainnya" pukul 14.05.
  expect(screen.getAllByText('Lainnya · 14.05')).toHaveLength(2)
  expect(screen.getByText('−Rp25.000')).toBeOnTheScreen()
  expect(screen.getByText('Tarik tunai')).toBeOnTheScreen()
  expect(screen.getByText('Pindah uang · 14.04 · termasuk biaya Rp2.500')).toBeOnTheScreen()
  expect(screen.getByText('Rp502.500')).toBeOnTheScreen()
  expect(screen.getByText('+Rp7.500.000')).toBeOnTheScreen()
})

it('membuka detail saat baris diketuk', async () => {
  const id = await createTransaction(db, { ...expense, note: 'Bakso' })
  await render(<TransactionList />)

  await fireEvent.press(await screen.findByText('Bakso'))

  expect(router.navigate).toHaveBeenCalledWith({ pathname: '/transaksi/[id]', params: { id } })
})

it('mengikuti tambah, ubah, dan hapus tanpa dipasang ulang', async () => {
  await render(<TransactionList />)
  await screen.findByText('Belum ada transaksi')

  const id = await createTransaction(db, { ...expense, note: 'Bakso' })
  await notifyChange()
  expect(screen.getByText('Bakso')).toBeOnTheScreen()

  await updateTransaction(db, id, { ...expense, note: 'Soto' })
  await notifyChange()
  expect(screen.getByText('Soto')).toBeOnTheScreen()

  await deleteTransaction(db, id)
  await notifyChange()
  expect(screen.getByText('Belum ada transaksi')).toBeOnTheScreen()
})

it('menampilkan pesan gagal, lalu membaca ulang saat "Coba lagi"', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  sqlite.exec('ALTER TABLE transactions RENAME TO hidden_transactions')

  await render(<TransactionList />)

  expect(await screen.findByText('Transaksi tidak bisa dibaca')).toBeOnTheScreen()
  expect(screen.queryByText('Belum ada transaksi')).not.toBeOnTheScreen()
  expect(warn).toHaveBeenCalledWith('DB_READ_FAILED')

  sqlite.exec('ALTER TABLE hidden_transactions RENAME TO transactions')
  await fireEvent.press(screen.getByRole('button', { name: 'Coba lagi' }))

  expect(await screen.findByText('Belum ada transaksi')).toBeOnTheScreen()
  warn.mockRestore()
})

it('menampilkan kerangka hanya bila memuat lebih dari 0,3 detik', async () => {
  // Query yang tidak pernah selesai.
  const stuck = { config: { table: {} }, then: () => ({ catch: () => {} }) }
  // `config` dan `limit` dipakai pemantau tabel kategori.
  const chain: Record<string, unknown> = { config: { table: {} }, then: stuck.then }
  Object.assign(chain, {
    select: () => chain,
    from: () => chain,
    leftJoin: () => chain,
    where: () => chain,
    orderBy: () => stuck,
    limit: () => stuck,
  })
  mockDatabase.current = chain as unknown as AppDatabase

  await render(<TransactionList />)
  expect(screen.queryByTestId('transaction-skeleton')).not.toBeOnTheScreen()
  await act(() => jest.advanceTimersByTime(SKELETON_DELAY))

  expect(screen.getByTestId('transaction-skeleton')).toBeOnTheScreen()
})

it('ikut berubah saat kategori diganti nama atau dihapus', async () => {
  const categoryId = await createCategory(db, 'expense', 'Jajan')
  await createTransaction(db, { ...expense, categoryId, store: 'Warung' })
  await render(<TransactionList />)
  expect(await screen.findByText('Jajan · 14.05')).toBeOnTheScreen()

  await renameCategory(db, categoryId, 'constructor')
  await notifyChange('categories')
  expect(screen.getByText('constructor · 14.05')).toBeOnTheScreen()

  await deleteCategory(db, categoryId)
  await notifyChange('categories')
  expect(screen.getByText('Lainnya · 14.05')).toBeOnTheScreen()
  expect(screen.getByText('Warung')).toBeOnTheScreen()
})
