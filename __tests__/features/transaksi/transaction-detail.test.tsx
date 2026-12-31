/** Test detail, ubah, dan hapus transaksi dengan service asli di atas SQLite memori. */
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { router, useLocalSearchParams } from 'expo-router'
import { Vibration } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import TransactionFormScreen from '@/app/transaksi-form'
import TransactionDetailScreen from '@/app/transaksi/[id]'
import { ToastProvider } from '@/components/toast'
import { seedDefaultCategories } from '@/db/seed'
import type { AppDatabase } from '@/db/types'
import type { TransactionInput } from '@/lib/transaction-types'
import { listCategories, renameCategory } from '@/services/categories'
import {
  createTransaction,
  deleteTransaction,
  getTransaction,
  listTransactions,
} from '@/services/transactions'

const mockDatabase: { current?: AppDatabase } = {}
const mockListeners = new Set<(event: { tableName: string }) => void>()
const mockGuard = { isActive: false }
const mockPhotos = new Set<string>()

jest.mock('@/services/photos', () => ({
  findPhoto: (name: string) => (mockPhotos.has(name) ? `file:///receipts/${name}` : null),
  deletePhoto: (name: string) => mockPhotos.delete(name),
}))

jest.mock('@/db/client', () => ({ getDatabase: () => mockDatabase.current }))
// Pengganti pendengar perubahan expo-sqlite; test yang memanggilnya setelah menulis.
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: (listener: (event: { tableName: string }) => void) => {
    mockListeners.add(listener)
    return { remove: () => mockListeners.delete(listener) }
  },
}))
jest.mock('@react-native-community/datetimepicker', () => ({
  DateTimePickerAndroid: { open: jest.fn() },
}))
jest.mock('expo-router', () => ({
  router: { canGoBack: () => true, back: jest.fn(), replace: jest.fn(), navigate: jest.fn() },
  useLocalSearchParams: jest.fn(),
  useNavigation: () => ({ dispatch: jest.fn(), addListener: jest.fn(() => jest.fn()) }),
}))
jest.mock('expo-router/react-navigation', () => ({
  usePreventRemove: (isActive: boolean) => {
    mockGuard.isActive = isActive
  },
}))

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 800 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}
const NOW = new Date(2026, 11, 28, 14, 5).getTime()

/** Kejadian sentuh minimal yang dibaca Pressable. */
const TOUCH_EVENT = { persist: jest.fn(), nativeEvent: {} }

// Render pertama tanpa cache transformasi bisa melewati batas bawaan 5 detik.
jest.setTimeout(15000)

const expense: TransactionInput = {
  type: 'expense',
  amount: 25_000,
  occurredAt: NOW - 60_000,
  source: 'scan',
  store: 'Toko Contoh',
}

let sqlite: Database
let db: AppDatabase
let warn: jest.SpyInstance

beforeEach(() => {
  jest.useFakeTimers({ now: NOW })
  jest.clearAllMocks()
  mockListeners.clear()
  mockPhotos.clear()
  warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  jest.spyOn(Vibration, 'vibrate').mockImplementation(() => {})
  sqlite = new Database(':memory:')
  const connection = drizzle(sqlite)
  migrate(connection, { migrationsFolder: 'drizzle' })
  seedDefaultCategories(connection)
  db = connection
  mockDatabase.current = db
})

afterEach(() => {
  jest.useRealTimers()
  warn.mockRestore()
  sqlite.close()
})

/** Membuka satu rute dengan parameter `id`. */
async function open(Route: () => React.ReactElement, id: number | string) {
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: String(id) })
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ToastProvider>
        <Route />
      </ToastProvider>
    </SafeAreaProvider>,
  )
}

/** Memberi tahu pendengar bahwa tabel transaksi berubah. */
async function notifyChange() {
  await act(async () => {
    mockListeners.forEach((listener) => listener({ tableName: 'transactions' }))
  })
}

/** Mengetuk sebuah teks. */
const tap = (text: string) => fireEvent.press(screen.getByText(text))

/** Mengisi satu isian berdasarkan labelnya. */
const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text)

describe('detail', () => {
  it('menampilkan jumlah, jenis, dan isian yang terisi saja', async () => {
    const id = await createTransaction(db, expense)

    await open(TransactionDetailScreen, id)

    expect(await screen.findByText('−Rp25.000')).toBeOnTheScreen()
    expect(screen.getByText('Pengeluaran')).toBeOnTheScreen()
    expect(screen.getByText('Lainnya')).toBeOnTheScreen()
    expect(screen.getByText('Toko Contoh')).toBeOnTheScreen()
    expect(screen.getByText('Hari ini, 14.04')).toBeOnTheScreen()
    expect(screen.getByText('Scan nota')).toBeOnTheScreen()
    expect(screen.queryByText('Keterangan')).toBeNull()
    expect(screen.queryByText('Biaya')).toBeNull()
  })

  it('menulis nominal dan biaya terpisah, tanpa kategori untuk pindah uang', async () => {
    const id = await createTransaction(db, {
      ...expense,
      type: 'transfer',
      amount: 100_000,
      fee: 2_500,
    })

    await open(TransactionDetailScreen, id)

    expect(await screen.findByText('Rp102.500')).toBeOnTheScreen()
    expect(screen.getByText('Rp100.000')).toBeOnTheScreen()
    expect(screen.getByText('Rp2.500')).toBeOnTheScreen()
    expect(screen.queryByText('Kategori')).toBeNull()
  })

  it.each(['999', 'abc', '-1'])('menampilkan gagal untuk id "%s"', async (id) => {
    await open(TransactionDetailScreen, id)

    expect(await screen.findByText('Transaksi tidak bisa dibuka')).toBeOnTheScreen()
    await tap('Kembali')
    expect(router.back).toHaveBeenCalledTimes(1)
  })

  it('menampilkan gagal saat database tidak bisa dibaca', async () => {
    sqlite.exec('ALTER TABLE transactions RENAME TO hidden')

    await open(TransactionDetailScreen, 1)

    expect(await screen.findByText('Transaksi tidak bisa dibuka')).toBeOnTheScreen()
    expect(warn).toHaveBeenCalledWith('DB_READ_FAILED')
  })

  it('membuka form ubah', async () => {
    const id = await createTransaction(db, expense)
    await open(TransactionDetailScreen, id)

    await fireEvent.press(await screen.findByRole('button', { name: 'Ubah' }))

    expect(router.navigate).toHaveBeenCalledWith({ pathname: '/transaksi-form', params: { id } })
  })

  it('mengikuti perubahan data tanpa dibuka ulang', async () => {
    const id = await createTransaction(db, expense)
    await open(TransactionDetailScreen, id)
    await screen.findByText('−Rp25.000')

    sqlite.exec('UPDATE transactions SET amount = 30000')
    await notifyChange()

    expect(screen.getByText('−Rp30.000')).toBeOnTheScreen()
  })
})

describe('hapus', () => {
  it('tidak mengubah apa pun saat "Batal"', async () => {
    const id = await createTransaction(db, expense)
    await open(TransactionDetailScreen, id)

    await fireEvent.press(await screen.findByRole('button', { name: 'Hapus' }))
    expect(screen.getByText('Hapus transaksi ini?')).toBeOnTheScreen()
    expect(screen.queryByText('Foto notanya ikut terhapus.')).toBeNull()
    await tap('Batal')

    expect(screen.queryByText('Hapus transaksi ini?')).toBeNull()
    expect(await listTransactions(db)).toHaveLength(1)
    expect(router.back).not.toHaveBeenCalled()
  })

  it('menyebut foto bila transaksinya punya foto', async () => {
    const id = await createTransaction(db, { ...expense, photoFile: 'nota.jpg' })
    await open(TransactionDetailScreen, id)

    await fireEvent.press(await screen.findByRole('button', { name: 'Hapus' }))

    expect(screen.getByText('Foto notanya ikut terhapus.')).toBeOnTheScreen()
  })

  it('menghapus sekali walau diketuk dua kali, tanpa layar gagal berkedip', async () => {
    const id = await createTransaction(db, expense)
    await open(TransactionDetailScreen, id)
    await fireEvent.press(await screen.findByRole('button', { name: 'Hapus' }))
    const confirm = screen.getAllByRole('button', { name: 'Hapus' }).at(-1)!

    await act(async () => {
      confirm.props.onClick(TOUCH_EVENT)
      confirm.props.onClick(TOUCH_EVENT)
    })
    await notifyChange()

    expect(await listTransactions(db)).toHaveLength(0)
    expect(screen.getByText('Transaksi dihapus')).toBeOnTheScreen()
    expect(router.back).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Transaksi tidak bisa dibuka')).toBeNull()
  })

  it('tetap menutup layar bila transaksi sudah terhapus lebih dulu', async () => {
    const id = await createTransaction(db, expense)
    await open(TransactionDetailScreen, id)
    await fireEvent.press(await screen.findByRole('button', { name: 'Hapus' }))
    await deleteTransaction(db, id)

    await fireEvent.press(screen.getAllByRole('button', { name: 'Hapus' }).at(-1)!)

    expect(router.back).toHaveBeenCalledTimes(1)
  })

  it('menampilkan pesan saat database gagal, dan bisa dicoba lagi', async () => {
    const id = await createTransaction(db, expense)
    await open(TransactionDetailScreen, id)
    await screen.findByText('−Rp25.000')
    sqlite.exec(
      "CREATE TRIGGER block BEFORE DELETE ON transactions BEGIN SELECT RAISE(ABORT, 'x'); END",
    )

    await fireEvent.press(screen.getByRole('button', { name: 'Hapus' }))
    await fireEvent.press(screen.getAllByRole('button', { name: 'Hapus' }).at(-1)!)

    expect(screen.getByText('Gagal. Coba lagi.')).toBeOnTheScreen()
    expect(screen.getByText('−Rp25.000')).toBeOnTheScreen()
    expect(warn).toHaveBeenCalledWith('DB_WRITE_FAILED')
    expect(router.back).not.toHaveBeenCalled()

    sqlite.exec('DROP TRIGGER block')
    await fireEvent.press(screen.getByRole('button', { name: 'Hapus' }))
    expect(screen.queryByText('Gagal. Coba lagi.')).toBeNull()
    await fireEvent.press(screen.getAllByRole('button', { name: 'Hapus' }).at(-1)!)
    expect(await listTransactions(db)).toHaveLength(0)
  })
})

describe('ubah', () => {
  it('terisi data lama dan belum dianggap berubah', async () => {
    const categories = await listCategories(db, 'expense')
    const shopping = categories.find((category) => category.name === 'Belanja')!
    const id = await createTransaction(db, { ...expense, fee: 2_500, categoryId: shopping.id })

    await open(TransactionFormScreen, id)

    expect(await screen.findByText('Ubah transaksi')).toBeOnTheScreen()
    expect(screen.getByLabelText('Nominal').props.value).toBe('25.000')
    expect(screen.getByLabelText('Biaya').props.value).toBe('2.500')
    expect(screen.getByLabelText('Toko').props.value).toBe('Toko Contoh')
    expect(await screen.findByRole('radio', { name: 'Belanja' })).toBeChecked()
    expect(mockGuard.isActive).toBe(false)
  })

  it('menyimpan semua isian sekali, dengan sumber dan foto lama', async () => {
    const id = await createTransaction(db, { ...expense, photoFile: 'nota.jpg' })
    await open(TransactionFormScreen, id)
    await screen.findByText('Ubah transaksi')
    await type('Nominal', '40000')
    await type('Toko', '')
    const button = screen.getByRole('button', { name: 'Simpan' })

    await act(async () => {
      button.props.onClick(TOUCH_EVENT)
      button.props.onClick(TOUCH_EVENT)
    })

    expect(await listTransactions(db)).toHaveLength(1)
    expect(await getTransaction(db, id)).toMatchObject({
      amount: 40_000,
      store: null,
      source: 'scan',
      photoFile: 'nota.jpg',
      occurredAt: expense.occurredAt,
      categorySystemKey: 'other',
    })
    expect(screen.getByText('Perubahan disimpan')).toBeOnTheScreen()
    expect(router.back).toHaveBeenCalledTimes(1)
  })

  it('tetap menyimpan isian bila transaksi sudah terhapus', async () => {
    const id = await createTransaction(db, expense)
    await open(TransactionFormScreen, id)
    await screen.findByText('Ubah transaksi')
    await type('Nominal', '40000')
    await deleteTransaction(db, id)

    await tap('Simpan')

    expect(screen.getByText('Gagal menyimpan. Coba lagi.')).toBeOnTheScreen()
    expect(screen.getByLabelText('Nominal').props.value).toBe('40.000')
    expect(await listTransactions(db)).toHaveLength(0)
    expect(router.back).not.toHaveBeenCalled()
  })

  it.each(['', '0'])('menolak nominal "%s" dan data lama tetap (F-01.3)', async (amount) => {
    const id = await createTransaction(db, expense)
    const before = await getTransaction(db, id)
    await open(TransactionFormScreen, id)
    await screen.findByText('Ubah transaksi')
    await type('Nominal', amount)

    await tap('Simpan')

    expect(screen.getByText('Nominal wajib diisi')).toBeOnTheScreen()
    expect(await getTransaction(db, id)).toEqual(before)
    expect(router.back).not.toHaveBeenCalled()
  })

  it('menolak waktu di masa depan dan data lama tetap (F-01.4)', async () => {
    const picker = jest.mocked(DateTimePickerAndroid.open)
    const tomorrow = new Date(2026, 11, 29)
    const id = await createTransaction(db, expense)
    const before = await getTransaction(db, id)
    await open(TransactionFormScreen, id)
    await screen.findByText('Ubah transaksi')
    await fireEvent.press(screen.getByRole('button', { name: /Tanggal dan jam/ }))
    await act(async () => picker.mock.calls[0][0].onValueChange?.({} as never, tomorrow))

    await tap('Simpan')

    expect(screen.getByText('Tanggal tidak boleh lebih dari waktu sekarang')).toBeOnTheScreen()
    expect(await getTransaction(db, id)).toEqual(before)
    expect(router.back).not.toHaveBeenCalled()
  })

  it('tidak membuka form untuk transaksi yang tidak ada', async () => {
    await open(TransactionFormScreen, 999)

    expect(await screen.findByText('Transaksi tidak bisa dibuka')).toBeOnTheScreen()
    expect(screen.queryByLabelText('Nominal')).toBeNull()
  })

  it('menampilkan gagal saat data lama tidak bisa dibaca', async () => {
    sqlite.exec('ALTER TABLE transactions RENAME TO hidden')

    await open(TransactionFormScreen, 1)

    expect(await screen.findByText('Transaksi tidak bisa dibuka')).toBeOnTheScreen()
    expect(warn).toHaveBeenCalledWith('DB_READ_FAILED')
  })
})

it('detail ikut berubah saat kategorinya diganti nama', async () => {
  const [category] = await listCategories(db, 'expense')
  const id = await createTransaction(db, { ...expense, categoryId: category.id })
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: String(id) })
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ToastProvider>
        <TransactionDetailScreen />
      </ToastProvider>
    </SafeAreaProvider>,
  )
  expect(screen.getByText('Makan dan minum')).toBeOnTheScreen()

  await renameCategory(db, category.id, 'Kuliner')
  await act(async () => mockListeners.forEach((listener) => listener({ tableName: 'categories' })))

  expect(screen.getByText('Kuliner')).toBeOnTheScreen()
})

describe('foto nota', () => {
  const withPhoto: TransactionInput = { ...expense, photoFile: 'nota.jpg' }

  it('menampilkan foto yang bisa dibuka layar penuh dan ditutup', async () => {
    mockPhotos.add('nota.jpg')
    await open(TransactionDetailScreen, await createTransaction(db, withPhoto))

    await fireEvent.press(await screen.findByRole('imagebutton', { name: 'Foto nota' }))
    expect(screen.getByTestId('zoom-area')).toBeOnTheScreen()
    await fireEvent.press(screen.getByRole('button', { name: 'Tutup' }))

    expect(screen.queryByTestId('zoom-area')).toBeNull()
  })

  it('menulis "Foto tidak ditemukan" bila filenya hilang', async () => {
    await open(TransactionDetailScreen, await createTransaction(db, withPhoto))

    expect(await screen.findByText('Foto tidak ditemukan')).toBeOnTheScreen()
    expect(screen.queryByRole('imagebutton', { name: 'Foto nota' })).toBeNull()
  })

  it('menulis "Foto tidak ditemukan" bila gambarnya tidak bisa dibuka', async () => {
    mockPhotos.add('nota.jpg')
    await open(TransactionDetailScreen, await createTransaction(db, withPhoto))

    await fireEvent(await screen.findByTestId('photo-thumbnail'), 'error')

    expect(screen.getByText('Foto tidak ditemukan')).toBeOnTheScreen()
  })

  it('tidak menampilkan bagian foto untuk transaksi tanpa foto', async () => {
    await open(TransactionDetailScreen, await createTransaction(db, expense))

    expect(await screen.findByText('Toko Contoh')).toBeOnTheScreen()
    expect(screen.queryByText('Foto nota')).toBeNull()
    expect(screen.queryByText('Foto tidak ditemukan')).toBeNull()
  })

  it('menghapus fotonya bersama transaksi', async () => {
    mockPhotos.add('nota.jpg')
    await open(TransactionDetailScreen, await createTransaction(db, withPhoto))

    await fireEvent.press(await screen.findByRole('button', { name: 'Hapus' }))
    expect(screen.getByText('Foto notanya ikut terhapus.')).toBeOnTheScreen()
    await fireEvent.press(screen.getAllByRole('button', { name: 'Hapus' }).at(-1)!)

    expect(mockPhotos.size).toBe(0)
  })
})
