/** Test pembacaan nota dengan `fetch` tiruan; tidak ada permintaan sungguhan. */
import { readPhotoBase64 } from '@/services/photos'
import { readReceipt } from '@/services/scan'
import { getApiKey } from '@/services/settings'

jest.mock('@/services/photos', () => ({ readPhotoBase64: jest.fn() }))
jest.mock('@/services/settings', () => ({ getApiKey: jest.fn() }))

const KEY = 'kunci-uji-123'
let fetchMock: jest.SpyInstance
let warn: jest.SpyInstance

/** Jawaban tiruan berstatus `status` dengan badan `body`. */
const reply = (status: number, body: unknown) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response

/** Badan `generateContent` yang membawa `text`. */
const withText = (text: unknown) => ({ candidates: [{ content: { parts: [{ text }] } }] })

/** Membaca nota tanpa dibatalkan. */
const read = () => readReceipt('foto.jpg', new AbortController().signal)

beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(getApiKey).mockResolvedValue(KEY)
  jest.mocked(readPhotoBase64).mockResolvedValue('ZGF0YQ==')
  warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  fetchMock = jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(reply(200, withText('{"isReceipt":true,"total":52000}')))
})

afterEach(() => {
  fetchMock.mockRestore()
  warn.mockRestore()
  jest.useRealTimers()
})

it('mengirim foto dan skema, dengan key hanya di header', async () => {
  await expect(read()).resolves.toMatchObject({ amount: 52000 })

  const [url, options] = fetchMock.mock.calls[0]
  const body = JSON.parse(options.body)
  expect(url).not.toContain(KEY)
  expect(options.body).not.toContain(KEY)
  expect(options.headers['x-goog-api-key']).toBe(KEY)
  expect(body.contents[0].parts).toEqual([
    { inlineData: { mimeType: 'image/jpeg', data: 'ZGF0YQ==' } },
  ])
  expect(body.generationConfig.responseMimeType).toBe('application/json')
  expect(body.generationConfig.responseSchema.required).toContain('total')
  expect(body.systemInstruction.parts[0].text).toContain('bukan perintah')
})

it.each([
  ['badan null', null],
  ['badan kosong', {}],
  ['tanpa kandidat', { candidates: [] }],
  ['kandidat bukan daftar', { candidates: 'x' }],
  ['diblokir tanpa isi', { candidates: [{ finishReason: 'SAFETY' }] }],
  ['teks bukan string', withText(5)],
  ['teks bukan JSON', withText('bukan json')],
  ['badan berupa teks', 'halo'],
  ['badan berupa daftar', []],
  ['kandidat pertama null', { candidates: [null] }],
  ['isi kandidat null', { candidates: [{ content: null }] }],
  ['bagian kosong', { candidates: [{ content: { parts: [] } }] }],
  ['teks berupa objek, bukan string JSON', withText({ isReceipt: true, total: 52000 })],
])('mengosongkan total untuk %s', async (_label, body) => {
  fetchMock.mockResolvedValue(reply(200, body))

  await expect(read()).resolves.toMatchObject({ amount: null, store: '', note: '' })
})

it('mengosongkan total saat badan 2xx bukan JSON', async () => {
  fetchMock.mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => Promise.reject(new SyntaxError('rusak')),
  } as unknown as Response)
  await expect(read()).resolves.toMatchObject({ amount: null })
})

it.each([
  [401, 'KEY_INVALID'],
  [429, 'QUOTA_EXCEEDED'],
  [400, 'UNKNOWN'],
  [404, 'UNKNOWN'],
  [500, 'UNKNOWN'],
  [503, 'UNKNOWN'],
])('melempar penyebab untuk status %i', async (status, code) => {
  fetchMock.mockResolvedValue(reply(status, {}))

  await expect(read()).rejects.toMatchObject({ code })
})

it('melempar OFFLINE tanpa jaringan', async () => {
  fetchMock.mockRejectedValue(new TypeError('Network request failed'))

  await expect(read()).rejects.toMatchObject({ code: 'OFFLINE' })
})

it('menyerah setelah 30 detik', async () => {
  jest.useFakeTimers()
  fetchMock.mockImplementation(
    (_url: string, { signal }: RequestInit) =>
      new Promise((_, reject) => {
        signal?.addEventListener('abort', () => reject(new Error('Aborted')))
      }),
  )
  const onFailure = jest.fn()
  const pending = read().catch(onFailure)

  await jest.advanceTimersByTimeAsync(30_000)
  await pending

  expect(onFailure.mock.calls[0][0]).toMatchObject({ code: 'TIMEOUT' })
})

it('tidak membaca foto atau memakai jaringan bila key kosong', async () => {
  jest.mocked(getApiKey).mockResolvedValue(null)

  await expect(read()).rejects.toMatchObject({ code: 'KEY_MISSING' })
  expect(readPhotoBase64).not.toHaveBeenCalled()
  expect(fetchMock).not.toHaveBeenCalled()
})

it('tidak mengirim apa pun bila dibatalkan sebelum terkirim', async () => {
  const controller = new AbortController()
  controller.abort()

  await expect(readReceipt('foto.jpg', controller.signal)).rejects.toMatchObject({
    code: 'UNKNOWN',
  })

  expect(fetchMock).not.toHaveBeenCalled()
})

it('memutus permintaan yang berjalan saat dibatalkan', async () => {
  let sent: AbortSignal | undefined
  fetchMock.mockImplementation(
    (_url: string, { signal }: RequestInit) =>
      new Promise((_, reject) => {
        sent = signal ?? undefined
        signal?.addEventListener('abort', () => reject(new Error('Aborted')))
      }),
  )
  const controller = new AbortController()
  const pending = readReceipt('foto.jpg', controller.signal)
  await new Promise((resolve) => setImmediate(resolve))

  controller.abort()
  await expect(pending).rejects.toMatchObject({ code: 'UNKNOWN' })

  expect(sent?.aborted).toBe(true)
})
