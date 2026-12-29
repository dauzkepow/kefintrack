/** Test grafik dan rincian kategori Beranda di atas SQLite memori. */
import { act, fireEvent, render, screen, within } from '@testing-library/react-native'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { AccessibilityInfo } from 'react-native'

import { seedDefaultCategories } from '@/db/seed'
import type { AppDatabase } from '@/db/types'
import { PeriodSummary } from '@/features/beranda/period-summary'
import type { TransactionInput } from '@/lib/transaction-types'
import { createCategory, deleteCategory, renameCategory } from '@/services/categories'
import { CHANGE_QUIET_MS } from '@/services/table-changes'
import { createTransaction } from '@/services/transactions'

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
async function notifyChange(tableName: string) {
  await act(async () => {
    mockListeners.forEach((listener) => listener({ tableName }))
    await jest.advanceTimersByTimeAsync(CHANGE_QUIET_MS)
  })
}

/** Membuat kategori pengeluaran bernama `name` beserta satu transaksinya. */
async function spend(name: string, amount: number) {
  const categoryId = await createCategory(db, 'expense', name)
  await createTransaction(db, { ...expense, amount, categoryId })
  return categoryId
}

/** Teks seluruh baris rincian, satu entri per baris. */
function rowTexts() {
  return screen.queryAllByTestId('category-row').map((row) =>
    within(row)
      .getAllByText(/./)
      .map((node) => node.props.children as string),
  )
}

/** Jumlah rupiah semua baris rincian. */
function sumOfRows() {
  return rowTexts().reduce((sum, texts) => sum + Number(texts[2].replace(/\D/g, '')), 0)
}

/** Teks jumlah di tengah grafik. */
function centerAmount(text: string) {
  return within(screen.getByTestId('donut-center')).getByText(text)
}

it('periode kosong menampilkan lingkaran abu, Rp0, dan tanpa rincian', async () => {
  await render(<PeriodSummary />)

  expect(await screen.findByText('Belum ada transaksi')).toBeOnTheScreen()
  expect(screen.getByTestId('donut-empty', { includeHiddenElements: true })).toBeTruthy()
  expect(screen.queryAllByTestId('donut-slice', { includeHiddenElements: true })).toHaveLength(0)
  expect(screen.queryAllByTestId('category-row')).toHaveLength(0)
  expect(centerAmount('Rp0')).toBeOnTheScreen()
})

it('satu kategori menjadi lingkaran penuh 100%', async () => {
  await createTransaction(db, expense)

  await render(<PeriodSummary />)

  await screen.findAllByTestId('category-row')
  const slices = screen.getAllByTestId('donut-slice', { includeHiddenElements: true })
  expect(slices).toHaveLength(1)
  expect(slices[0].props.strokeDasharray).toBeFalsy()
  expect(rowTexts()).toEqual([['Lainnya', '100%', '−Rp25.000']])
})

it('lebih dari 6 kategori: grafik menggabungkan, daftar tetap semua, jumlah = total', async () => {
  for (let i = 1; i <= 8; i += 1) await spend(`Uji ${i}`, i * 10_000)
  // Biaya pindah uang ikut rincian lewat "Biaya admin".
  await createTransaction(db, { ...expense, type: 'transfer', amount: 100_000, fee: 2_500 })

  await render(<PeriodSummary />)

  await screen.findAllByTestId('category-row')
  expect(rowTexts()).toHaveLength(9)
  expect(screen.getAllByTestId('donut-slice', { includeHiddenElements: true })).toHaveLength(7)
  expect(screen.getByText(/^Kategori lain \d+%$/)).toBeOnTheScreen()
  expect(sumOfRows()).toBe(362_500)
  expect(centerAmount('−Rp362.500')).toBeOnTheScreen()
})

it('kategori yang sangat kecil tertulis 0% dan tetap punya irisan', async () => {
  await spend('Besar', 1_000_000)
  await spend('Kecil', 1)

  await render(<PeriodSummary />)

  await screen.findAllByTestId('category-row')
  expect(rowTexts()[1]).toEqual(['Kecil', '0%', '−Rp1'])
  expect(screen.getAllByTestId('donut-slice', { includeHiddenElements: true })).toHaveLength(2)
})

it('pilihan Pemasukan bertahan saat periode diganti', async () => {
  await createTransaction(db, expense)
  await createTransaction(db, { ...expense, type: 'income', amount: 7_500_000 })
  await render(<PeriodSummary />)
  await screen.findAllByTestId('category-row')

  await fireEvent.press(screen.getByRole('radio', { name: 'Pemasukan' }))

  expect(centerAmount('+Rp7.500.000')).toBeOnTheScreen()
  expect(sumOfRows()).toBe(7_500_000)

  await fireEvent.press(screen.getByRole('radio', { name: 'Tahunan' }))

  expect(screen.getByRole('radio', { name: 'Pemasukan' })).toBeChecked()
})

it('jenis tanpa uang di periode berisi menampilkan lingkaran abu', async () => {
  await createTransaction(db, expense)
  await render(<PeriodSummary />)
  await screen.findAllByTestId('category-row')

  await fireEvent.press(screen.getByRole('radio', { name: 'Pemasukan' }))

  expect(screen.getByTestId('donut-empty', { includeHiddenElements: true })).toBeTruthy()
  expect(screen.queryAllByTestId('category-row')).toHaveLength(0)
  expect(screen.queryByText('Belum ada transaksi')).not.toBeOnTheScreen()
})

it('mengikuti ganti nama dan hapus kategori', async () => {
  const categoryId = await spend('Kopi', 15_000)
  await render(<PeriodSummary />)
  await screen.findByText('Kopi')

  await renameCategory(db, categoryId, 'Jajan')
  await notifyChange('categories')
  expect(screen.getByText('Jajan')).toBeOnTheScreen()

  await deleteCategory(db, categoryId)
  await notifyChange('categories')
  expect(rowTexts()).toEqual([['Lainnya', '100%', '−Rp15.000']])
})

it('gagal membaca rincian saja menyembunyikan semua angka', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  await createTransaction(db, expense)
  // Total masih terbaca, tetapi join ke kategori gagal.
  sqlite.exec('ALTER TABLE categories RENAME COLUMN name TO hidden_name')

  await render(<PeriodSummary />)

  expect(await screen.findByText('Data tidak bisa dibaca')).toBeOnTheScreen()
  expect(screen.queryByTestId('total-card')).not.toBeOnTheScreen()
  expect(screen.queryByTestId('donut-center')).not.toBeOnTheScreen()
  expect(warn).toHaveBeenCalledWith('DB_READ_FAILED')
  warn.mockRestore()
})

it.each([
  [false, 1],
  [true, 0],
])('"Kurangi animasi" %s: penutup gambar berjumlah %d', async (isReduced, coverCount) => {
  const setting = jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(isReduced)
  await createTransaction(db, expense)

  await render(<PeriodSummary />)
  await screen.findAllByTestId('category-row')

  expect(screen.queryAllByTestId('donut-cover', { includeHiddenElements: true })).toHaveLength(
    coverCount,
  )
  setting.mockRestore()
})
