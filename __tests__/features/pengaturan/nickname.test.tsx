/** Test nama panggilan dari Pengaturan sampai sapaan Beranda, di atas SQLite memori. */
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { ToastProvider } from '@/components/toast'
import type { AppDatabase } from '@/db/types'
import { GreetingHeader } from '@/features/beranda/greeting-header'
import { ProfileSection } from '@/features/pengaturan/profile-section'
import { getNickname, setNickname } from '@/services/settings'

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

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 800 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

// Render pertama tanpa cache transformasi bisa melewati batas bawaan 5 detik.
jest.setTimeout(15000)

let sqlite: Database
let db: AppDatabase
let warn: jest.SpyInstance

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 29, 10, 59) })
  mockListeners.clear()
  warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  sqlite = new Database(':memory:')
  const connection = drizzle(sqlite)
  migrate(connection, { migrationsFolder: 'drizzle' })
  db = connection
  mockDatabase.current = db
})

afterEach(() => {
  jest.useRealTimers()
  warn.mockRestore()
  sqlite.close()
})

/** Merender sapaan Beranda dan isian Pengaturan sekaligus, seperti tab yang tetap terpasang. */
const renderBoth = () =>
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ToastProvider>
        <GreetingHeader />
        <ProfileSection />
      </ToastProvider>
    </SafeAreaProvider>,
  )

/** Memberi tahu pendengar bahwa tabel pengaturan berubah. */
const notifyChange = () =>
  act(async () => mockListeners.forEach((listener) => listener({ tableName: 'settings' })))

/** Mengambil isian nama panggilan. */
const field = () => screen.getByLabelText('Nama panggilan')

/** Mengisi isian nama panggilan dengan `name`. */
const type = (name: string) => fireEvent.changeText(field(), name)

/** Mengetuk tombol berlabel `name`. */
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }))

it('awalnya menyapa dan mengisi "Bayu", dan isian dibatasi 20 karakter', async () => {
  await renderBoth()

  expect(screen.getByRole('header', { name: 'Selamat pagi, Bayu 👋' })).toBeOnTheScreen()
  expect(field().props.value).toBe('Bayu')
  expect(field().props.maxLength).toBe(20)
  expect(screen.getByText('4/20')).toBeOnTheScreen()
  expect(screen.getByTestId('avatar', { includeHiddenElements: true })).toBeTruthy()
  expect(screen.queryByTestId('avatar')).toBeNull()
})

it('menyimpan nama baru, memunculkan toast, dan bertahan saat dipasang ulang', async () => {
  const view = await renderBoth()

  await type('  Dika ')
  await press('Simpan')
  await notifyChange()

  expect(screen.getByText('Nama disimpan')).toBeOnTheScreen()
  expect(screen.getByRole('header', { name: 'Selamat pagi, Dika 👋' })).toBeOnTheScreen()
  expect(field().props.value).toBe('Dika')

  await view.unmount()
  await renderBoth()
  expect(screen.getByRole('header', { name: 'Selamat pagi, Dika 👋' })).toBeOnTheScreen()
})

it.each(['', '   ', '\u200B\u200B'])('menolak %j; nama lama tetap dipakai', async (name) => {
  await setNickname(db, 'Dika')
  await renderBoth()

  await type(name)
  await press('Simpan')

  expect(screen.getByText('Nama panggilan wajib diisi')).toBeOnTheScreen()
  expect(screen.queryByText('Nama disimpan')).toBeNull()
  expect(screen.getByRole('header', { name: 'Selamat pagi, Dika 👋' })).toBeOnTheScreen()
  await expect(getNickname(db)).resolves.toBe('Dika')

  await type('R')
  expect(screen.queryByText('Nama panggilan wajib diisi')).toBeNull()
})

it('menolak nama terlalu panjang yang lolos dari batas isian', async () => {
  await renderBoth()

  await type('a'.repeat(21))
  await press('Simpan')

  expect(screen.getByText('Gagal menyimpan. Coba lagi.')).toBeOnTheScreen()
  await expect(getNickname(db)).resolves.toBe('Bayu')
})

it('gagal tulis: isian tetap, pesan tampil, tanpa toast', async () => {
  await renderBoth()
  sqlite.exec('ALTER TABLE settings RENAME TO hidden_settings')

  await type('Dika')
  await press('Simpan')

  expect(screen.getByText('Gagal menyimpan. Coba lagi.')).toBeOnTheScreen()
  expect(field().props.value).toBe('Dika')
  expect(screen.queryByText('Nama disimpan')).toBeNull()
  expect(warn).toHaveBeenCalledWith('DB_WRITE_FAILED')
})

it('gagal baca: sapaan memakai "Bayu", isian diganti "Coba lagi" yang membaca ulang', async () => {
  await setNickname(db, 'Dika')
  sqlite.exec('ALTER TABLE settings RENAME TO hidden_settings')
  await renderBoth()

  expect(screen.getByRole('header', { name: 'Selamat pagi, Bayu 👋' })).toBeOnTheScreen()
  expect(screen.getByText('Data tidak bisa dibaca')).toBeOnTheScreen()
  expect(screen.queryByLabelText('Nama panggilan')).toBeNull()

  sqlite.exec('ALTER TABLE hidden_settings RENAME TO settings')
  await press('Coba lagi')

  expect(field().props.value).toBe('Dika')
})

it('sapaan berganti saat jam melewati 11.00', async () => {
  await renderBoth()

  await act(() => jest.advanceTimersByTime(60 * 1000))

  expect(screen.getByRole('header', { name: 'Selamat siang, Bayu 👋' })).toBeOnTheScreen()
})
