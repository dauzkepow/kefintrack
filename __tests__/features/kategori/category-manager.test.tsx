/** Test layar kelola kategori dengan service asli di atas SQLite memori. */
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { router, useLocalSearchParams } from 'expo-router'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import SettingsScreen from '@/app/(tabs)/pengaturan'
import CategoriesScreen from '@/app/kategori'
import { ToastProvider } from '@/components/toast'
import { seedDefaultCategories } from '@/db/seed'
import type { AppDatabase } from '@/db/types'
import { CategoryPicker } from '@/features/transaksi/category-picker'
import { createCategory, deleteCategory, listCategories } from '@/services/categories'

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
jest.mock('expo-router', () => ({
  router: { canGoBack: () => true, back: jest.fn(), replace: jest.fn(), navigate: jest.fn() },
  useLocalSearchParams: jest.fn(),
  useFocusEffect: jest.fn(),
}))

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 800 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}
/** Kejadian sentuh minimal yang dibaca Pressable. */
const TOUCH_EVENT = { persist: jest.fn(), nativeEvent: {} }

// Render pertama tanpa cache transformasi bisa melewati batas bawaan 5 detik.
jest.setTimeout(15000)

let sqlite: Database
let db: AppDatabase
let warn: jest.SpyInstance

beforeEach(() => {
  jest.useFakeTimers()
  jest.clearAllMocks()
  mockListeners.clear()
  jest.mocked(useLocalSearchParams).mockReturnValue({})
  warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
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

/** Merender layar kelola kategori. */
const renderScreen = () =>
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ToastProvider>
        <CategoriesScreen />
      </ToastProvider>
    </SafeAreaProvider>,
  )

/** Memberi tahu pendengar bahwa tabel kategori berubah. */
const notifyChange = () =>
  act(async () => mockListeners.forEach((listener) => listener({ tableName: 'categories' })))

/** Mengetuk tombol berdasarkan labelnya. */
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }))

/** Mengisi nama di modal. */
const typeName = (name: string) =>
  fireEvent.changeText(screen.getByLabelText('Nama kategori'), name)

/** Nama semua kategori pengeluaran di database. */
const expenseNames = async () =>
  (await listCategories(db, 'expense')).map((category) => category.name)

it('menampilkan pengeluaran dulu; kategori sistem tanpa tombol yang dilarang', async () => {
  await renderScreen()

  expect(screen.getByRole('radio', { name: 'Pengeluaran' })).toBeChecked()
  expect(screen.getByRole('button', { name: 'Ubah Belanja' })).toBeOnTheScreen()
  expect(screen.getByRole('button', { name: 'Hapus Belanja' })).toBeOnTheScreen()
  expect(screen.getByRole('button', { name: 'Ubah Biaya admin' })).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: 'Hapus Biaya admin' })).toBeNull()
  expect(screen.getByText('Lainnya')).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: 'Ubah Lainnya' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Hapus Lainnya' })).toBeNull()
})

it('membuka jenis sesuai alamat dan bisa berpindah jenis', async () => {
  jest.mocked(useLocalSearchParams).mockReturnValue({ type: 'income' })
  await renderScreen()
  expect(screen.getByText('Gaji')).toBeOnTheScreen()

  await fireEvent.press(screen.getByText('Pengeluaran'))

  expect(screen.getByText('Belanja')).toBeOnTheScreen()
  expect(screen.queryByText('Gaji')).toBeNull()
})

it('menambah kategori: daftar ikut berubah, toast tampil, modal tertutup', async () => {
  await renderScreen()

  await press('Tambah kategori')
  await typeName('Jajan')
  await press('Simpan')
  await notifyChange()

  expect(screen.getByRole('button', { name: 'Hapus Jajan' })).toBeOnTheScreen()
  expect(screen.getByText('Kategori disimpan')).toBeOnTheScreen()
  expect(screen.queryByLabelText('Nama kategori')).toBeNull()
})

it('menyimpan sekali walau "Simpan" diketuk dua kali', async () => {
  await renderScreen()
  await press('Tambah kategori')
  await typeName('Jajan')
  const button = screen.getByRole('button', { name: 'Simpan' })

  await act(async () => {
    button.props.onClick(TOUCH_EVENT)
    button.props.onClick(TOUCH_EVENT)
  })

  expect(await expenseNames()).toHaveLength(8)
  expect(warn).not.toHaveBeenCalled()
})

it.each([
  ['   ', 'Nama kategori wajib diisi'],
  ['belanja ', 'Nama ini sudah dipakai'],
])('menahan modal untuk nama %j', async (name, message) => {
  await renderScreen()
  await press('Tambah kategori')
  await typeName(name)

  await press('Simpan')

  expect(screen.getByText(message)).toBeOnTheScreen()
  expect(screen.getByLabelText('Nama kategori').props.value).toBe(name)
  expect(await expenseNames()).toHaveLength(7)

  await typeName('Lain lagi')
  expect(screen.queryByText(message)).toBeNull()
})

it.each([
  ['   ', 'Nama kategori wajib diisi'],
  ['tagihan ', 'Nama ini sudah dipakai'],
])('menolak ganti nama menjadi %j; nama lama tetap (F-01.10)', async (name, message) => {
  await renderScreen()
  await press('Ubah Belanja')
  await typeName(name)

  await press('Simpan')

  expect(screen.getByText(message)).toBeOnTheScreen()
  expect(screen.getByLabelText('Nama kategori').props.value).toBe(name)
  expect(await expenseNames()).toContain('Belanja')
})

it('membatasi isian 30 huruf dan menampilkan hitungannya', async () => {
  await renderScreen()
  await press('Tambah kategori')
  await typeName('Jajan')

  expect(screen.getByLabelText('Nama kategori').props.maxLength).toBe(30)
  expect(screen.getByText('5/30')).toBeOnTheScreen()
})

it('menampilkan pesan gagal simpan saat database menolak menulis', async () => {
  await renderScreen()
  await press('Tambah kategori')
  await typeName('Jajan')
  sqlite.pragma('query_only = ON')

  await press('Simpan')

  expect(screen.getByText('Gagal menyimpan. Coba lagi.')).toBeOnTheScreen()
  expect(warn).toHaveBeenCalledWith('DB_WRITE_FAILED')
  sqlite.pragma('query_only = OFF')
  await press('Simpan')
  expect(await expenseNames()).toContain('Jajan')
})

it('mengganti nama dengan isian awal nama lama; "Batal" tidak mengubah apa pun', async () => {
  await renderScreen()

  await press('Ubah Belanja')
  expect(screen.getByLabelText('Nama kategori').props.value).toBe('Belanja')
  await typeName('Dibatalkan')
  await press('Batal')
  expect(await expenseNames()).toContain('Belanja')

  await press('Ubah Belanja')
  await typeName('Kebutuhan')
  await press('Simpan')
  await notifyChange()

  expect(screen.getByRole('button', { name: 'Ubah Kebutuhan' })).toBeOnTheScreen()
  expect(screen.queryByText('Belanja')).toBeNull()
})

it('menghapus hanya setelah dikonfirmasi', async () => {
  await renderScreen()

  await press('Hapus Belanja')
  expect(screen.getByText('Hapus kategori Belanja?')).toBeOnTheScreen()
  expect(screen.getByText('Transaksinya pindah ke Lainnya.')).toBeOnTheScreen()
  await press('Batal')
  expect(await expenseNames()).toContain('Belanja')

  await press('Hapus Belanja')
  await press('Hapus')
  await notifyChange()

  expect(await expenseNames()).not.toContain('Belanja')
  expect(screen.queryByText('Belanja')).toBeNull()
})

it('menampilkan pesan saat hapus gagal; kategorinya tetap ada', async () => {
  await renderScreen()
  sqlite.pragma('query_only = ON')

  await press('Hapus Belanja')
  await press('Hapus')

  expect(screen.getByText('Gagal. Coba lagi.')).toBeOnTheScreen()
  expect(screen.getByText('Belanja')).toBeOnTheScreen()
})

it('menampilkan gagal baca tanpa tombol tambah, lalu membaca ulang', async () => {
  sqlite.exec('ALTER TABLE categories RENAME TO hidden')
  await renderScreen()
  expect(screen.getByText('Kategori tidak bisa dibaca')).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: 'Tambah kategori' })).toBeNull()

  sqlite.exec('ALTER TABLE hidden RENAME TO categories')
  await press('Coba lagi')

  expect(screen.getByText('Belanja')).toBeOnTheScreen()
})

it('dibuka dari Pengaturan', async () => {
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ToastProvider>
        <SettingsScreen />
      </ToastProvider>
    </SafeAreaProvider>,
  )

  await press('Kelola kategori')

  expect(router.navigate).toHaveBeenCalledWith({
    pathname: '/kategori',
    params: { type: 'expense' },
  })
})

it('pilihan di form: chip "Kelola", kategori baru muncul, pilihan yang dihapus dilepas', async () => {
  const id = await createCategory(db, 'income', 'Hadiah')
  const onSelect = jest.fn()
  await render(<CategoryPicker type="income" selectedId={id} onSelect={onSelect} />)
  expect(screen.getByRole('radio', { name: 'Hadiah' })).toBeChecked()

  await press('Kelola')
  expect(router.navigate).toHaveBeenCalledWith({
    pathname: '/kategori',
    params: { type: 'income' },
  })

  await createCategory(db, 'income', 'Sewa')
  await notifyChange()
  expect(screen.getByRole('radio', { name: 'Sewa' })).toBeOnTheScreen()
  expect(onSelect).not.toHaveBeenCalled()

  await deleteCategory(db, id)
  await notifyChange()
  expect(screen.queryByRole('radio', { name: 'Hadiah' })).toBeNull()
  expect(onSelect).toHaveBeenCalledWith(undefined)
})
