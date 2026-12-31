/**
 * Test alur scan utuh: potret, jawaban Gemini tiruan, form terisi, lalu simpan ke SQLite
 * memori. Hanya kamera, file, SecureStore, dan `fetch` yang tiruan.
 */
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { ToastProvider } from '@/components/toast'
import { seedDefaultCategories } from '@/db/seed'
import type { AppDatabase } from '@/db/types'
import { CameraScreen } from '@/features/scan/camera-screen'
import { deletePhoto, discardTempPhoto, keepPhoto } from '@/services/photos'
import { createTransaction, listTransactions } from '@/services/transactions'

const mockDatabase: { current?: AppDatabase } = {}
const mockGuard = { isActive: false }

jest.mock('@/db/client', () => ({ getDatabase: () => mockDatabase.current }))
jest.mock('expo-sqlite', () => ({ addDatabaseChangeListener: () => ({ remove: jest.fn() }) }))
jest.mock('@react-native-community/datetimepicker', () => ({
  DateTimePickerAndroid: { open: jest.fn() },
}))
jest.mock('expo-camera', () => {
  const React = jest.requireActual('react')
  return {
    useCameraPermissions: () => [{ granted: true, canAskAgain: true }, jest.fn(), mockRead],
    CameraView: ({ ref, onCameraReady }: { ref: unknown; onCameraReady: () => void }) => {
      React.useEffect(() => onCameraReady(), [onCameraReady])
      React.useImperativeHandle(ref, () => ({
        takePictureAsync: async () => ({ uri: 'asli.jpg' }),
      }))
      return null
    },
  }
})
const mockRead = jest.fn(async () => {})
jest.mock('expo-router', () => ({
  router: { canGoBack: () => true, back: jest.fn(), replace: jest.fn(), navigate: jest.fn() },
  useNavigation: () => ({ dispatch: jest.fn(), addListener: () => jest.fn() }),
}))
jest.mock('expo-router/react-navigation', () => ({
  usePreventRemove: (isActive: boolean) => {
    mockGuard.isActive = isActive
  },
}))
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }))
jest.mock('@/services/photos', () => ({
  preparePhoto: jest.fn(async () => 'kecil.jpg'),
  discardTempPhoto: jest.fn(),
  readPhotoBase64: jest.fn(async () => 'ZGF0YQ=='),
  keepPhoto: jest.fn(async () => 'simpan.jpg'),
  deletePhoto: jest.fn(),
}))
jest.mock('@/services/settings', () => ({ getApiKey: jest.fn(async () => 'kunci-uji') }))

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 800 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}
const NOW = new Date(2026, 11, 28, 14, 5).getTime()
const UNREAD = 'Total tidak terbaca. Isi sendiri atau foto ulang.'

jest.setTimeout(15000)

let fetchMock: jest.SpyInstance

/**
 * Memotret dengan Gemini tiruan yang menjawab `answer`. `isFirstReplyKept` mempertahankan jawaban
 * sekali pakai yang sudah disiapkan pemanggil.
 */
async function scanReceipt(answer: object, { isFirstReplyKept = false } = {}) {
  if (!isFirstReplyKept) fetchMock.mockReset()
  fetchMock.mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: JSON.stringify(answer) }] } }],
    }),
  } as Response)
  const view = await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ToastProvider>
        <CameraScreen />
      </ToastProvider>
    </SafeAreaProvider>,
  )
  await fireEvent.press(screen.getByRole('button', { name: 'Potret' }))
  await act(async () => jest.advanceTimersByTimeAsync(50))
  return view
}

/** Isi database saat ini. */
const stored = () => listTransactions(mockDatabase.current as AppDatabase)

/** Menekan tombol menurut namanya. */
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }))

beforeEach(() => {
  jest.useFakeTimers({ now: NOW })
  jest.clearAllMocks()
  const database = drizzle(new Database(':memory:'))
  migrate(database, { migrationsFolder: 'drizzle' })
  seedDefaultCategories(database)
  mockDatabase.current = database
  fetchMock = jest.spyOn(globalThis, 'fetch')
})

afterEach(() => {
  fetchMock.mockRestore()
  jest.useRealTimers()
})

const RECEIPT = {
  isReceipt: true,
  total: 52000,
  store: 'Minimarket',
  date: '2026-12-23',
  description: 'Belanja di Minimarket',
}

it('mengisi form dan tidak menyimpan apa pun sebelum "Simpan"', async () => {
  await scanReceipt(RECEIPT)

  expect(screen.getByDisplayValue('52.000')).toBeOnTheScreen()
  expect(screen.getByDisplayValue('Minimarket')).toBeOnTheScreen()
  expect(screen.getByDisplayValue('Belanja di Minimarket')).toBeOnTheScreen()
  expect(screen.getByText('Periksa dulu sebelum disimpan')).toBeOnTheScreen()
  expect(screen.getByTestId('photo-thumbnail')).toHaveProp('source', { uri: 'kecil.jpg' })
  expect(screen.queryByRole('button', { name: 'Foto ulang' })).toBeNull()
  expect(mockGuard.isActive).toBe(true)
  await expect(stored()).resolves.toHaveLength(0)

  await press('Simpan')

  await expect(stored()).resolves.toMatchObject([
    {
      type: 'expense',
      amount: 52000,
      store: 'Minimarket',
      note: 'Belanja di Minimarket',
      occurredAt: new Date(2026, 11, 23, 14, 5).getTime(),
      source: 'scan',
      photoFile: 'simpan.jpg',
    },
  ])
})

it('mengosongkan total untuk foto yang bukan nota, lalu "Foto ulang" ke kamera', async () => {
  await scanReceipt({ ...RECEIPT, isReceipt: false })

  expect(screen.getByText(UNREAD)).toBeOnTheScreen()
  expect(screen.queryByDisplayValue('52.000')).toBeNull()
  expect(screen.queryByDisplayValue('Minimarket')).toBeNull()
  expect(mockGuard.isActive).toBe(false)

  await press('Foto ulang')

  expect(discardTempPhoto).toHaveBeenCalledWith('kecil.jpg')
  expect(screen.getByRole('button', { name: 'Potret' })).toBeOnTheScreen()
  await expect(stored()).resolves.toHaveLength(0)
})

it.each([404, 500, 503])(
  'status %i menampilkan "Gagal. Coba lagi.", bukan form, lalu bisa diulang',
  async (status) => {
    jest.spyOn(console, 'warn').mockImplementation(() => {})
    fetchMock.mockResolvedValueOnce({ ok: false, status, json: async () => ({}) } as Response)
    await scanReceipt(RECEIPT, { isFirstReplyKept: true })

    expect(screen.getByText('Gagal. Coba lagi.')).toBeOnTheScreen()
    expect(screen.queryByText(UNREAD)).toBeNull()
    await press('Coba lagi')
    await act(async () => jest.advanceTimersByTimeAsync(50))

    expect(screen.getByDisplayValue('52.000')).toBeOnTheScreen()
  },
)

it('menanyakan dulu sebelum "Foto ulang" membuang isian sendiri', async () => {
  await scanReceipt({ ...RECEIPT, total: null })
  await fireEvent.changeText(screen.getByLabelText('Toko'), 'Warung')

  await press('Foto ulang')
  expect(screen.getByText('Buang isian?')).toBeOnTheScreen()
  expect(discardTempPhoto).not.toHaveBeenCalled()
  await press('Buang')

  expect(discardTempPhoto).toHaveBeenCalledWith('kecil.jpg')
  expect(screen.getByRole('button', { name: 'Potret' })).toBeOnTheScreen()
})

/** Mencatat lebih dulu pengeluaran yang sama dengan isi `RECEIPT`. */
const storeSameExpense = () =>
  createTransaction(mockDatabase.current as AppDatabase, {
    type: 'expense',
    amount: 52000,
    occurredAt: new Date(2026, 11, 23, 8, 0).getTime(),
    source: 'manual',
  })

it('memperingatkan transaksi ganda; "Batal" tidak menyimpan, "Tetap simpan" menyimpan', async () => {
  await storeSameExpense()
  await scanReceipt(RECEIPT)

  await press('Simpan')

  expect(screen.getByText('Mungkin sudah tercatat')).toBeOnTheScreen()
  expect(screen.getByText('Sudah ada pengeluaran Rp52.000 pada tanggal ini.')).toBeOnTheScreen()
  await press('Batal')
  expect(screen.queryByText('Mungkin sudah tercatat')).toBeNull()
  expect(screen.getByDisplayValue('52.000')).toBeOnTheScreen()
  expect(keepPhoto).not.toHaveBeenCalled()
  await expect(stored()).resolves.toHaveLength(1)

  await press('Simpan')
  await press('Tetap simpan')

  expect(keepPhoto).toHaveBeenCalledTimes(1)
  await expect(stored()).resolves.toHaveLength(2)
})

it('menghapus foto permanen bila database gagal menyimpan, dan form tetap ada', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {})
  await scanReceipt(RECEIPT)
  // Gagal setelah foto disalin.
  jest.mocked(keepPhoto).mockImplementationOnce(async () => {
    const database = mockDatabase.current as AppDatabase
    database.run(sql`DROP TABLE transactions`)
    return 'simpan.jpg'
  })

  await press('Simpan')

  expect(deletePhoto).toHaveBeenCalledWith('simpan.jpg')
  expect(screen.getByText('Gagal menyimpan. Coba lagi.')).toBeOnTheScreen()
  expect(discardTempPhoto).not.toHaveBeenCalled()
})

it('memperbesar foto hasil scan dari form', async () => {
  await scanReceipt(RECEIPT)

  await fireEvent.press(screen.getByRole('imagebutton', { name: 'Foto nota' }))
  expect(screen.getByTestId('zoom-area')).toBeOnTheScreen()
  await press('Tutup')

  expect(screen.queryByTestId('zoom-area')).toBeNull()
})

it('menghapus foto sementara setelah disimpan dan layar ditutup, foto permanen tetap', async () => {
  const view = await scanReceipt(RECEIPT)
  await press('Simpan')
  await view.unmount()

  expect(discardTempPhoto).toHaveBeenCalledWith('kecil.jpg')
  expect(deletePhoto).not.toHaveBeenCalled()
})

/** Jawaban gagal tiruan yang badannya memantulkan API key. */
const echoingKey = (status: number) =>
  ({
    ok: false,
    status,
    json: async () => ({ error: { message: 'API key not valid: kunci-uji' } }),
  }) as Response

it.each<[string, string, () => void]>([
  [
    'OFFLINE',
    'Scan nota butuh internet',
    () => fetchMock.mockRejectedValueOnce(new TypeError('gagal mengirim kunci-uji')),
  ],
  [
    'KEY_INVALID',
    'API key salah atau ditolak Gemini',
    () => fetchMock.mockResolvedValueOnce(echoingKey(400)),
  ],
  [
    'QUOTA_EXCEEDED',
    'Kuota Gemini habis. Coba lagi nanti.',
    () => fetchMock.mockResolvedValueOnce(echoingKey(429)),
  ],
  [
    'TIMEOUT',
    'Gemini tidak menjawab dalam 30 detik',
    () =>
      fetchMock.mockImplementationOnce(
        (_url: string, { signal }: RequestInit) =>
          new Promise((_, reject) => {
            signal?.addEventListener('abort', () => reject(new Error('kunci-uji')))
          }),
      ),
  ],
])(
  '%s: tidak menyimpan apa pun dan key tidak tampil atau tercatat',
  async (code, message, fail) => {
    const spies = (['log', 'info', 'warn', 'error'] as const).map((method) =>
      jest.spyOn(console, method).mockImplementation(() => {}),
    )
    fetchMock.mockReset()
    fail()
    await scanReceipt(RECEIPT, { isFirstReplyKept: true })
    if (code === 'TIMEOUT') await act(async () => jest.advanceTimersByTimeAsync(30_000))

    expect(screen.getByText(message)).toBeOnTheScreen()
    expect(screen.queryByText(/kunci-uji/)).toBeNull()
    // Hanya kode error yang dicatat: tanpa key, isi foto, atau pesan asli.
    expect(spies.flatMap((spy) => spy.mock.calls)).toEqual([[code]])
    expect(keepPhoto).not.toHaveBeenCalled()
    await expect(stored()).resolves.toHaveLength(0)
    spies.forEach((spy) => spy.mockRestore())
  },
)
