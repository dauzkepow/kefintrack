/** Test isian API key Gemini di Pengaturan (F-04.9) dengan SecureStore tiruan. */
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { CoveredContext } from '@/components/covered-context'
import { ToastProvider } from '@/components/toast'
import { ScanSection } from '@/features/pengaturan/scan-section'

const mockStore = new Map<string, string>()
const mockGetItem = jest.fn()
const mockSetItem = jest.fn()
const mockFocus: { effect?: () => (() => void) | undefined } = {}

// Tanpa navigator, test sendiri yang menjalankan pembersih efek fokus (pindah menu).
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => (() => void) | undefined) => {
    mockFocus.effect = effect
  },
}))

jest.mock('expo-secure-store', () => ({
  getItemAsync: (key: string) => mockGetItem(key),
  setItemAsync: (key: string, value: string) => mockSetItem(key, value),
}))

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 800 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}
const KEY = 'kunci-uji-123'

// Render pertama tanpa cache transformasi bisa melewati batas bawaan 5 detik.
jest.setTimeout(15000)

let consoleSpies: jest.SpyInstance[]

beforeEach(() => {
  mockStore.clear()
  mockGetItem.mockReset().mockImplementation(async (key: string) => mockStore.get(key) ?? null)
  mockSetItem.mockReset().mockImplementation(async (key: string, value: string) => {
    mockStore.set(key, value)
  })
  consoleSpies = (['log', 'info', 'warn', 'error'] as const).map((method) =>
    jest.spyOn(console, method).mockImplementation(() => {}),
  )
})

afterEach(() => consoleSpies.forEach((spy) => spy.mockRestore()))

/** Kelompok "Scan dan chatbot" dengan status tertutup kunci yang bisa diatur. */
const section = (isCovered: boolean) => (
  <SafeAreaProvider initialMetrics={METRICS}>
    <ToastProvider>
      <CoveredContext.Provider value={isCovered}>
        <ScanSection />
      </CoveredContext.Provider>
    </ToastProvider>
  </SafeAreaProvider>
)

/** Merender kelompok "Scan dan chatbot" lalu menunggu pembacaan selesai. */
async function renderSection() {
  const view = await render(section(false))
  await act(async () => {})
  return view
}

/** Mengambil isian API key. */
const field = () => screen.getByLabelText('API key Gemini')

/** Mengetuk tombol berlabel `name` lalu menunggu akibatnya. */
async function press(name: string) {
  await fireEvent.press(screen.getByRole('button', { name }))
  await act(async () => {})
}

/** Semua teks yang pernah dicatat ke console. */
const loggedText = () => JSON.stringify(consoleSpies.flatMap((spy) => spy.mock.calls))

it('awalnya kosong, tersembunyi, tanpa saran keyboard dan isi otomatis', async () => {
  await renderSection()

  expect(field().props).toMatchObject({
    value: '',
    secureTextEntry: true,
    autoCorrect: false,
    autoCapitalize: 'none',
    importantForAutofill: 'no',
  })
})

it('menyimpan key bersih ke SecureStore, lalu tampil tersembunyi saat dibuka lagi', async () => {
  const view = await renderSection()

  await fireEvent.changeText(field(), ` ${KEY}\n`)
  await press('Simpan')

  expect(mockStore.get('gemini_api_key')).toBe(KEY)
  expect(screen.getByText('API key disimpan')).toBeOnTheScreen()

  await view.unmount()
  await renderSection()

  expect(field().props.value).toBe(KEY)
  expect(field().props.secureTextEntry).toBe(true)
  expect(loggedText()).not.toContain(KEY)
})

it('tombol mata menampilkan lalu menyembunyikan, dan menyimpan menyembunyikan lagi', async () => {
  await renderSection()
  await fireEvent.changeText(field(), KEY)

  await press('Lihat API key')
  expect(field().props.secureTextEntry).toBe(false)

  await press('Sembunyikan API key')
  expect(field().props.secureTextEntry).toBe(true)

  await press('Lihat API key')
  await press('Simpan')
  expect(field().props.secureTextEntry).toBe(true)
})

it('menolak isian kosong tanpa menimpa key lama', async () => {
  mockStore.set('gemini_api_key', KEY)
  await renderSection()

  await fireEvent.changeText(field(), '   ')
  await press('Simpan')

  expect(screen.getByText('API key belum diisi')).toBeOnTheScreen()
  expect(mockStore.get('gemini_api_key')).toBe(KEY)

  await fireEvent.changeText(field(), 'a')
  expect(screen.queryByText('API key belum diisi')).toBeNull()
})

it('gagal tulis: isian tetap, pesan tampil, key tidak ikut tercatat', async () => {
  mockSetItem.mockRejectedValue(new Error(`keystore menolak ${KEY}`))
  await renderSection()

  await fireEvent.changeText(field(), KEY)
  await press('Simpan')

  expect(screen.getByText('Gagal menyimpan. Coba lagi.')).toBeOnTheScreen()
  expect(screen.queryByText('API key disimpan')).toBeNull()
  expect(field().props.value).toBe(KEY)
  expect(loggedText()).toContain('DB_WRITE_FAILED')
  expect(loggedText()).not.toContain(KEY)
})

it('gagal baca: isian diganti "Coba lagi" yang membaca ulang', async () => {
  mockStore.set('gemini_api_key', KEY)
  mockGetItem.mockRejectedValueOnce(new Error('keystore'))
  await renderSection()

  expect(screen.getByText('Data tidak bisa dibaca')).toBeOnTheScreen()
  expect(screen.queryByLabelText('API key Gemini')).toBeNull()

  await press('Coba lagi')

  expect(field().props.value).toBe(KEY)
})

it('selama membaca, isian terkunci dan "Simpan" tidak menulis', async () => {
  mockGetItem.mockReturnValue(new Promise(() => {}))
  await renderSection()

  await press('Simpan')

  expect(field().props.editable).toBe(false)
  expect(mockSetItem).not.toHaveBeenCalled()
})

it('tersembunyi lagi setelah pindah menu', async () => {
  await renderSection()
  await press('Lihat API key')

  await act(async () => mockFocus.effect?.()?.())

  expect(field().props.secureTextEntry).toBe(true)
  expect(screen.getByRole('button', { name: 'Lihat API key' })).toBeOnTheScreen()
})

it('tersembunyi saat terkunci atau ke latar belakang, dan tetap tersembunyi sesudahnya', async () => {
  const view = await renderSection()
  await press('Lihat API key')

  await view.rerender(section(true))
  expect(field().props.secureTextEntry).toBe(true)

  await view.rerender(section(false))
  expect(field().props.secureTextEntry).toBe(true)
})

it.each(['\u201Ckunci-uji\u201D', 'kunci\u200Euji'])(
  'menolak %j tanpa menimpa key lama',
  async (badKey) => {
    mockStore.set('gemini_api_key', KEY)
    await renderSection()

    await fireEvent.changeText(field(), badKey)
    await press('Simpan')

    expect(screen.getByText('API key salah atau ditolak Gemini')).toBeOnTheScreen()
    expect(mockStore.get('gemini_api_key')).toBe(KEY)
  },
)
