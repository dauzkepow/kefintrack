/** Test form tambah transaksi dengan service asli di atas SQLite memori. */
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { router } from 'expo-router'
import { Keyboard, ScrollView, Vibration, type TextInput } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { ToastProvider } from '@/components/toast'
import { TOAST_DURATION } from '@/constants/layout'
import { seedDefaultCategories } from '@/db/seed'
import type { AppDatabase } from '@/db/types'
import { TransactionForm } from '@/features/transaksi/transaction-form'
import { useAmountFocus } from '@/features/transaksi/use-form-navigation'
import { createCategory, deleteCategory, listCategories } from '@/services/categories'
import { listTransactions } from '@/services/transactions'

const mockDatabase: { current?: AppDatabase } = {}
const mockDispatch = jest.fn()
const mockListeners: Record<string, (event: { data: { closing: boolean } }) => void> = {}
const mockNavigation = {
  dispatch: mockDispatch,
  addListener: (name: string, listener: (event: { data: { closing: boolean } }) => void) => {
    mockListeners[name] = listener
    return jest.fn()
  },
}
const mockDatabaseListeners = new Set<(event: { tableName: string }) => void>()
const mockGuard: {
  isActive: boolean
  onBlocked?: (event: { data: { action: unknown } }) => void
} = { isActive: false }

jest.mock('@/db/client', () => ({ getDatabase: () => mockDatabase.current }))
// Kategori dipantau lewat pendengar perubahan expo-sqlite.
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: (listener: (event: { tableName: string }) => void) => {
    mockDatabaseListeners.add(listener)
    return { remove: () => mockDatabaseListeners.delete(listener) }
  },
}))
jest.mock('@react-native-community/datetimepicker', () => ({
  DateTimePickerAndroid: { open: jest.fn() },
}))
jest.mock('expo-router', () => ({
  router: { canGoBack: () => true, back: jest.fn(), replace: jest.fn(), navigate: jest.fn() },
  useNavigation: () => mockNavigation,
}))
jest.mock('expo-router/react-navigation', () => ({
  usePreventRemove: (isActive: boolean, onBlocked: typeof mockGuard.onBlocked) => {
    mockGuard.isActive = isActive
    mockGuard.onBlocked = onBlocked
  },
}))

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 800 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}
const NOW = new Date(2026, 11, 28, 14, 5).getTime()

// Render pertama tanpa cache transformasi bisa melewati batas bawaan 5 detik.
jest.setTimeout(15000)

/** Kejadian sentuh minimal yang dibaca Pressable. */
const TOUCH_EVENT = { persist: jest.fn(), nativeEvent: {} }

let sqlite: Database
let db: AppDatabase

beforeEach(async () => {
  jest.useFakeTimers({ now: NOW })
  jest.clearAllMocks()
  mockDatabaseListeners.clear()
  sqlite = new Database(':memory:')
  const database = drizzle(sqlite)
  migrate(database, { migrationsFolder: 'drizzle' })
  seedDefaultCategories(database)
  db = database
  mockDatabase.current = database
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ToastProvider>
        <TransactionForm />
      </ToastProvider>
    </SafeAreaProvider>,
  )
})

afterEach(() => {
  jest.useRealTimers()
  sqlite.close()
})

/** Memberi tahu pendengar bahwa tabel kategori berubah. */
const notifyCategoryChange = () =>
  act(async () =>
    mockDatabaseListeners.forEach((listener) => listener({ tableName: 'categories' })),
  )

/** Mengisi satu isian berdasarkan labelnya. */
const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text)

/** Mengetuk sebuah teks. */
const tap = (text: string) => fireEvent.press(screen.getByText(text))

it('memakai nilai awal F-01.2', () => {
  expect(screen.getByRole('radio', { name: 'Pengeluaran' })).toBeChecked()
  expect(screen.getByRole('radio', { name: 'Lainnya' })).toBeChecked()
  expect(screen.getByText('Hari ini, 14.05')).toBeOnTheScreen()
  expect(screen.getByLabelText('Nominal').props.value).toBe('')
  expect(screen.queryByLabelText('Biaya')).toBeNull()
  expect(mockGuard.isActive).toBe(false)
})

it('memberi titik ribuan dan membatasi nominal', async () => {
  await type('Nominal', '1500000')
  expect(screen.getByLabelText('Nominal').props.value).toBe('1.500.000')

  // Di atas batas ditolak, bukan dipotong, agar jumlah tidak berubah diam-diam.
  await type('Nominal', '99999999999999')
  expect(screen.getByLabelText('Nominal').props.value).toBe('1.500.000')
})

it.each(['1,500,000', 'Total 2 item Rp50.000'])(
  'mempertahankan nominal lama saat "%s" ditempel',
  async (pasted) => {
    await type('Nominal', '7000')
    await type('Nominal', pasted)

    expect(screen.getByLabelText('Nominal').props.value).toBe('7.000')
  },
)

it.each(['', '0'])('menolak nominal "%s"', async (amount) => {
  await type('Nominal', amount)
  await tap('Simpan')

  expect(screen.getByText('Nominal wajib diisi')).toBeOnTheScreen()
  expect(await listTransactions(db)).toHaveLength(0)
  expect(router.back).not.toHaveBeenCalled()

  await type('Nominal', '5')
  expect(screen.queryByText('Nominal wajib diisi')).toBeNull()
})

it('menyimpan sekali walau "Simpan" diketuk dua kali, lalu toast dan kembali', async () => {
  const vibrate = jest.spyOn(Vibration, 'vibrate').mockImplementation(() => {})
  await type('Nominal', '25000')
  await type('Keterangan', 'Makan siang')
  await tap('Makan dan minum')
  const button = screen.getByRole('button', { name: 'Simpan' })

  // Dua ketukan dalam satu `act`: yang kedua datang sebelum layar sempat dirender ulang.
  await act(async () => {
    button.props.onClick(TOUCH_EVENT)
    button.props.onClick(TOUCH_EVENT)
  })

  const [saved, ...others] = await listTransactions(db)
  expect(others).toHaveLength(0)
  expect(saved).toMatchObject({
    type: 'expense',
    amount: 25_000,
    fee: 0,
    note: 'Makan siang',
    categoryName: 'Makan dan minum',
    source: 'manual',
    occurredAt: NOW,
  })
  expect(screen.getByText('Transaksi disimpan')).toBeOnTheScreen()
  expect(router.back).toHaveBeenCalledTimes(1)
  expect(vibrate).toHaveBeenCalledTimes(1)
  expect(mockGuard.isActive).toBe(false)

  await act(async () => jest.advanceTimersByTime(TOAST_DURATION))
  expect(screen.queryByText('Transaksi disimpan')).toBeNull()
})

it('menyimpan pindah uang tanpa kategori, dengan biaya', async () => {
  await tap('Pindah uang')
  expect(screen.queryByText('Kategori')).toBeNull()
  await type('Nominal', '100000')
  await tap('Tambah biaya')
  await type('Biaya', '2500')

  await tap('Simpan')

  expect((await listTransactions(db))[0]).toMatchObject({
    type: 'transfer',
    fee: 2500,
    categoryId: null,
  })
})

it('menyembunyikan biaya untuk pemasukan dan tidak mengirim biaya lama', async () => {
  await tap('Tambah biaya')
  await type('Biaya', '2500')
  await tap('Pemasukan')
  expect(screen.queryByLabelText('Biaya')).toBeNull()
  expect(screen.queryByText('Tambah biaya')).toBeNull()
  expect(screen.getByRole('radio', { name: 'Lainnya' })).toBeChecked()
  await type('Nominal', '50000')
  await tap('Gaji')

  await tap('Simpan')

  expect((await listTransactions(db))[0]).toMatchObject({
    type: 'income',
    fee: 0,
    categoryName: 'Gaji',
  })
})

it('kembali ke "Lainnya" saat jenis diganti', async () => {
  await tap('Belanja')
  await tap('Pemasukan')
  await tap('Pengeluaran')

  expect(screen.getByRole('radio', { name: 'Lainnya' })).toBeChecked()
  expect(await listCategories(db, 'expense')).toHaveLength(7)
  expect(mockGuard.isActive).toBe(false)
})

it('menolak waktu di masa depan yang dipilih lewat pemilih', async () => {
  const open = jest.mocked(DateTimePickerAndroid.open)
  await type('Nominal', '1000')
  await fireEvent.press(screen.getByRole('button', { name: /Tanggal dan jam/ }))
  await act(async () => open.mock.calls[0][0].onValueChange?.({} as never, new Date(NOW)))
  await act(async () =>
    open.mock.calls[1][0].onValueChange?.({} as never, new Date(2026, 11, 28, 23, 0)),
  )
  expect(screen.getByText('Hari ini, 23.00')).toBeOnTheScreen()

  await tap('Simpan')

  expect(screen.getByText('Tanggal tidak boleh lebih dari waktu sekarang')).toBeOnTheScreen()
  expect(await listTransactions(db)).toHaveLength(0)
})

it('menutup keyboard dan menggulir ke pesan tanggal setiap "Simpan" ditolak', async () => {
  const dismiss = jest.spyOn(Keyboard, 'dismiss')
  const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(() => {})
  const open = jest.mocked(DateTimePickerAndroid.open)
  await type('Nominal', '1000')
  await fireEvent.press(screen.getByRole('button', { name: /Tanggal dan jam/ }))
  await act(async () => open.mock.calls[0][0].onValueChange?.({} as never, new Date(2026, 11, 29)))
  await fireEvent(screen.getByTestId('date-field'), 'layout', {
    nativeEvent: { layout: { y: 480 } },
  })

  await tap('Simpan')
  await tap('Simpan')

  expect(dismiss).toHaveBeenCalledTimes(2)
  expect(scrollTo).toHaveBeenCalledTimes(2)
  expect(scrollTo).toHaveBeenLastCalledWith({ y: 480 })
  dismiss.mockRestore()
  scrollTo.mockRestore()
})

it('menyimpan 1500, bukan 150050, saat "1.500,50" ditempel', async () => {
  await type('Nominal', '1.500,50')
  expect(screen.getByLabelText('Nominal').props.value).toBe('1.500,')

  await tap('Simpan')

  expect((await listTransactions(db))[0]).toMatchObject({ amount: 1500 })
})

it('tetap menyimpan isian saat database gagal, dan bisa dicoba lagi', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  await type('Nominal', '7000')
  sqlite.exec('ALTER TABLE transactions RENAME TO hidden')

  await tap('Simpan')

  expect(screen.getByText('Gagal menyimpan. Coba lagi.')).toBeOnTheScreen()
  expect(screen.getByLabelText('Nominal').props.value).toBe('7.000')
  expect(warn).toHaveBeenCalledWith('DB_WRITE_FAILED')

  sqlite.exec('ALTER TABLE hidden RENAME TO transactions')
  await tap('Simpan')
  expect(await listTransactions(db)).toHaveLength(1)
  warn.mockRestore()
})

it('bertanya "Buang isian?" dan bisa lanjut atau buang', async () => {
  const action = { type: 'GO_BACK' }
  await type('Toko', 'Warung')
  expect(mockGuard.isActive).toBe(true)

  await act(async () => mockGuard.onBlocked?.({ data: { action } }))
  expect(screen.getByText('Buang isian?')).toBeOnTheScreen()
  await tap('Lanjut isi')
  expect(screen.queryByText('Buang isian?')).toBeNull()
  expect(mockDispatch).not.toHaveBeenCalled()

  await act(async () => mockGuard.onBlocked?.({ data: { action } }))
  await tap('Buang')
  expect(mockDispatch).toHaveBeenCalledWith(action)
})

it('menampilkan hitungan huruf setelah 160', async () => {
  await type('Keterangan', 'a'.repeat(160))
  expect(screen.queryByText('160/200')).toBeNull()

  await type('Keterangan', 'a'.repeat(161))
  expect(screen.getByText('161/200')).toBeOnTheScreen()
})

it('kembali lewat tombol di kepala layar', async () => {
  await fireEvent.press(screen.getByRole('button', { name: 'Kembali' }))

  expect(router.back).toHaveBeenCalledTimes(1)
})

it('tetap bisa menyimpan saat kategori gagal dibaca, lalu membaca ulang', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  sqlite.exec('ALTER TABLE categories RENAME TO hidden')
  await tap('Pemasukan')
  expect(screen.getByText('Kategori tidak bisa dibaca')).toBeOnTheScreen()
  expect(screen.queryByRole('radio', { name: 'Makan dan minum' })).toBeNull()

  sqlite.exec('ALTER TABLE hidden RENAME TO categories')
  await tap('Coba lagi')

  expect(screen.getByRole('radio', { name: 'Gaji' })).toBeOnTheScreen()
  expect(screen.queryByText('Kategori tidak bisa dibaca')).toBeNull()
  warn.mockRestore()
})

it('membuka keyboard nominal sekali, setelah layar selesai masuk', async () => {
  const { result } = await renderHook(() => useAmountFocus())
  const focus = jest.fn()
  result.current.current = { focus } as unknown as TextInput

  mockListeners.transitionEnd({ data: { closing: true } })
  expect(focus).not.toHaveBeenCalled()

  mockListeners.transitionEnd({ data: { closing: false } })
  expect(focus).toHaveBeenCalledTimes(1)
})

it('tidak memilih sendiri kategori baru setelah kategori terpilih dihapus', async () => {
  const hobbyId = await createCategory(db, 'expense', 'Hobi')
  await notifyCategoryChange()
  await type('Nominal', '15000')
  await tap('Hobi')
  await tap('Kelola')

  // Di layar kelola: "Hobi" dihapus lalu "Zakat" ditambah, sebelum form sempat membaca ulang.
  await deleteCategory(db, hobbyId)
  await createCategory(db, 'expense', 'Zakat')
  await notifyCategoryChange()

  expect(screen.getByRole('radio', { name: 'Zakat' })).not.toBeChecked()
  expect(screen.getByRole('radio', { name: 'Lainnya' })).toBeChecked()

  await tap('Simpan')
  expect((await listTransactions(db))[0]).toMatchObject({ categoryName: 'Lainnya' })
})
