/** Test isian dan tes API key Gemini di Pengaturan (F-04.8, F-04.9): SecureStore dan fetch tiruan. */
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

describe('Tes API key', () => {
  const OLD_KEY = 'AIzaLamaContohBukanKunci111'
  const NEW_KEY = 'AIzaBaruContohBukanKunci222'
  let fetchMock: jest.SpyInstance

  /** Jawaban tiruan berstatus `status`. */
  const reply = (status: number) =>
    ({ ok: status === 200, status, json: async () => ({}) }) as Response

  beforeEach(() => {
    mockStore.set('gemini_api_key', OLD_KEY)
    fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(reply(200))
  })

  afterEach(() => fetchMock.mockRestore())

  it('menguji isi isian, lalu menyimpannya bila diterima', async () => {
    await renderSection()
    await fireEvent.changeText(field(), NEW_KEY)

    await press('Tes API key')

    expect(fetchMock.mock.calls[0][1].headers['x-goog-api-key']).toBe(NEW_KEY)
    expect(mockStore.get('gemini_api_key')).toBe(NEW_KEY)
    expect(screen.getByText('API key berhasil dan bisa digunakan')).toBeOnTheScreen()
    expect(loggedText()).not.toContain(NEW_KEY)
  })

  it.each([
    [429, 'Kuota Gemini habis. Coba lagi nanti.', 'Coba lagi'],
    [403, 'API key salah atau ditolak Gemini', 'Periksa API key'],
    [500, 'Gagal. Coba lagi.', 'Coba lagi'],
  ])('status %i: pesan "%s" dan key lama tetap', async (status, message, action) => {
    fetchMock.mockResolvedValue(reply(status))
    await renderSection()
    await fireEvent.changeText(field(), NEW_KEY)

    await press('Tes API key')

    expect(screen.getByText(message)).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: action })).toBeOnTheScreen()
    expect(mockStore.get('gemini_api_key')).toBe(OLD_KEY)
    expect(screen.queryByText('API key berhasil dan bisa digunakan')).toBeNull()
    expect(loggedText()).not.toContain(NEW_KEY)
  })

  it('tanpa internet: "Coba lagi" mengulang tes', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'))
    await renderSection()

    await press('Tes API key')
    expect(screen.getByText('Tes butuh internet')).toBeOnTheScreen()

    await press('Coba lagi')
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(screen.queryByText('Tes butuh internet')).toBeNull()
  })

  it('tidak ada jawaban 30 detik: pesan tampil, "Coba lagi", key lama tetap', async () => {
    jest.useFakeTimers()
    fetchMock.mockImplementation(
      (_url: string, { signal }: RequestInit) =>
        new Promise((_, reject) => {
          signal?.addEventListener('abort', () => reject(new Error('Aborted')))
        }),
    )
    await renderSection()
    await fireEvent.changeText(field(), NEW_KEY)

    await press('Tes API key')
    await act(async () => jest.advanceTimersByTimeAsync(30_000))

    expect(screen.getByText('Gemini tidak menjawab dalam 30 detik')).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeOnTheScreen()
    expect(mockStore.get('gemini_api_key')).toBe(OLD_KEY)
    expect(loggedText()).not.toContain(NEW_KEY)
    jest.useRealTimers()
  })

  it('isian kosong: pesan tanpa memakai jaringan', async () => {
    mockStore.clear()
    await renderSection()

    await press('Tes API key')

    expect(screen.getByText('API key belum diisi')).toBeOnTheScreen()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('selama mengetes, isian terkunci, tidak bisa simpan atau tes ganda', async () => {
    let answer: (response: Response) => void = () => {}
    fetchMock.mockReturnValue(new Promise((resolve) => (answer = resolve)))
    await renderSection()

    await press('Tes API key')
    await press('Simpan')
    await press('Mengetes...')

    expect(field().props.editable).toBe(false)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(mockSetItem).not.toHaveBeenCalled()

    await act(async () => answer(reply(200)))
    expect(field().props.editable).toBe(true)
  })

  it('tidak menyimpan bila isian sudah dilepas sebelum Gemini menjawab', async () => {
    let answer: (response: Response) => void = () => {}
    fetchMock.mockReturnValue(new Promise((resolve) => (answer = resolve)))
    const view = await renderSection()

    await press('Tes API key')
    await view.unmount()
    await act(async () => answer(reply(200)))

    expect(mockSetItem).not.toHaveBeenCalled()
  })

  it('tempelan ke tengah key tersembunyi mengganti key lama', async () => {
    await renderSection()

    await fireEvent.changeText(field(), OLD_KEY.slice(0, 7) + NEW_KEY + OLD_KEY.slice(7))

    expect(field().props.value).toBe(NEW_KEY)
  })

  it('saat key terlihat, isian tidak diubah diam-diam', async () => {
    await renderSection()
    await press('Lihat API key')

    await fireEvent.changeText(field(), OLD_KEY + NEW_KEY)

    expect(field().props.value).toBe(OLD_KEY + NEW_KEY)
  })
})
