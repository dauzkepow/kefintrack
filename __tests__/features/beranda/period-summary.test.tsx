/** Test ringkasan periode Beranda: `useLiveQuery` asli di atas SQLite memori. */
import { act, fireEvent, render, screen, within } from '@testing-library/react-native'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'

import { seedDefaultCategories } from '@/db/seed'
import type { AppDatabase } from '@/db/types'
import { PeriodSummary } from '@/features/beranda/period-summary'
import type { TransactionInput } from '@/lib/transaction-types'
import { createTransaction, deleteTransaction, updateTransaction } from '@/services/transactions'
import { CHANGE_QUIET_MS } from '@/services/table-changes'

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

const NOW = new Date(2026, 11, 29, 14, 5).getTime()
const LAST_MONTH = new Date(2026, 10, 30, 23, 59).getTime()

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

/** Memberi tahu pendengar bahwa tabel transaksi berubah. */
async function notifyChange() {
  await act(async () => {
    mockListeners.forEach((listener) => listener({ tableName: 'transactions' }))
    await jest.advanceTimersByTimeAsync(CHANGE_QUIET_MS)
  })
}

/** Pencarian terbatas di kartu total. */
function card() {
  return within(screen.getByTestId('total-card'))
}

/** Mengetuk tombol bernama `name`. */
async function press(name: string, role: 'button' | 'radio' = 'button') {
  await fireEvent.press(screen.getByRole(role, { name }))
}

it('mulai di Bulanan bulan berjalan; periode kosong menampilkan Rp0 dan keterangannya', async () => {
  await render(<PeriodSummary />)

  await screen.findByTestId('total-card')
  expect(card().getAllByText('Rp0')).toHaveLength(2)
  expect(screen.getByRole('radio', { name: 'Bulanan' })).toBeChecked()
  expect(screen.getByText('Desember 2026')).toBeOnTheScreen()
  expect(screen.getByText('Belum ada transaksi')).toBeOnTheScreen()
})

it('angka mengikuti jenis periode dan geser', async () => {
  await createTransaction(db, expense)
  await createTransaction(db, { ...expense, type: 'income', amount: 7_500_000 })
  await createTransaction(db, { ...expense, amount: 40_000, occurredAt: LAST_MONTH })

  await render(<PeriodSummary />)

  await screen.findByTestId('total-card')
  expect(card().getByText('+Rp7.500.000')).toBeOnTheScreen()
  expect(card().getByText('−Rp25.000')).toBeOnTheScreen()
  expect(screen.queryByText('Belum ada transaksi')).not.toBeOnTheScreen()

  await press('Periode sebelumnya')
  expect(screen.getByText('November 2026')).toBeOnTheScreen()
  expect(card().getByText('−Rp40.000')).toBeOnTheScreen()
  expect(screen.queryByText('+Rp7.500.000')).not.toBeOnTheScreen()

  await press('Periode berikutnya')
  expect(card().getByText('−Rp25.000')).toBeOnTheScreen()

  await press('Tahunan', 'radio')
  expect(screen.getByText('2026')).toBeOnTheScreen()
  expect(card().getByText('−Rp65.000')).toBeOnTheScreen()

  await press('Harian', 'radio')
  expect(screen.getByText('Hari ini')).toBeOnTheScreen()
  expect(card().getByText('−Rp25.000')).toBeOnTheScreen()
})

it('mengikuti tambah, ubah, dan hapus tanpa dipasang ulang', async () => {
  await render(<PeriodSummary />)
  await screen.findByText('Belum ada transaksi')

  const id = await createTransaction(db, expense)
  await notifyChange()
  expect(card().getByText('−Rp25.000')).toBeOnTheScreen()

  await updateTransaction(db, id, { ...expense, amount: 30_000 })
  await notifyChange()
  expect(card().getByText('−Rp30.000')).toBeOnTheScreen()

  await deleteTransaction(db, id)
  await notifyChange()
  expect(card().getAllByText('Rp0')).toHaveLength(2)
})

it('pindah uang tanpa biaya tidak dihitung dan periodenya tidak disebut kosong', async () => {
  await createTransaction(db, { ...expense, type: 'transfer', amount: 500_000 })

  await render(<PeriodSummary />)

  await screen.findByTestId('total-card')
  expect(card().getAllByText('Rp0')).toHaveLength(2)
  expect(screen.queryByText('Belum ada transaksi')).not.toBeOnTheScreen()
})

it('gagal baca menampilkan "Coba lagi" tanpa Rp0, dan pilihan periode bertahan', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  sqlite.exec('ALTER TABLE transactions RENAME TO hidden_transactions')

  await render(<PeriodSummary />)

  expect(await screen.findByText('Data tidak bisa dibaca')).toBeOnTheScreen()
  expect(screen.queryByText('Rp0')).not.toBeOnTheScreen()
  expect(screen.queryByTestId('total-card')).not.toBeOnTheScreen()
  expect(warn).toHaveBeenCalledWith('DB_READ_FAILED')

  await press('Tahunan', 'radio')
  sqlite.exec('ALTER TABLE hidden_transactions RENAME TO transactions')
  await press('Coba lagi')

  await screen.findByTestId('total-card')
  expect(card().getAllByText('Rp0')).toHaveLength(2)
  expect(screen.getByText('2026')).toBeOnTheScreen()
  warn.mockRestore()
})

it('gagal saat membaca ulang membuang angka lama', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  await createTransaction(db, expense)
  await render(<PeriodSummary />)
  await screen.findByTestId('total-card')

  sqlite.exec('ALTER TABLE transactions RENAME TO hidden_transactions')
  await notifyChange()

  expect(screen.getByText('Data tidak bisa dibaca')).toBeOnTheScreen()
  expect(screen.queryByText('−Rp25.000')).not.toBeOnTheScreen()
  warn.mockRestore()
})

it('periode berjalan ikut pindah saat bulan berganti', async () => {
  jest.setSystemTime(new Date(2026, 11, 31, 23, 59))
  await render(<PeriodSummary />)
  await screen.findByText('Desember 2026')

  await act(() => jest.advanceTimersByTime(2 * 60 * 1000))

  expect(screen.getByText('Januari 2027')).toBeOnTheScreen()
})
