/** Test klien Gemini dengan `fetch` tiruan; tidak ada permintaan sungguhan. */
import { testApiKey } from '@/services/gemini'

const KEY = 'kunci-uji-123'
let fetchMock: jest.SpyInstance

/** Jawaban tiruan berstatus `status` dengan badan JSON `body`. */
const reply = (status: number, body: unknown = {}) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response

beforeEach(() => {
  fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(reply(200))
})

afterEach(() => {
  fetchMock.mockRestore()
  jest.useRealTimers()
})

it('mengirim POST dengan key bersih di header, bukan di URL atau badan', async () => {
  await expect(testApiKey(` ${KEY}\n`)).resolves.toBeUndefined()

  const [url, options] = fetchMock.mock.calls[0]
  expect(url).toBe(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
  )
  expect(options.method).toBe('POST')
  expect(options.headers['x-goog-api-key']).toBe(KEY)
  expect(options.body).not.toContain(KEY)
  expect(JSON.parse(options.body).contents[0].parts[0].text).toBeTruthy()
})

it.each([
  ['', 'KEY_MISSING'],
  ['GEMINI_API_KEY=abc', 'KEY_INVALID'],
])('tidak menghubungi jaringan untuk key %j', async (key, code) => {
  await expect(testApiKey(key)).rejects.toMatchObject({ code })
  expect(fetchMock).not.toHaveBeenCalled()
})

it.each([
  [400, { error: { details: [{ reason: 'API_KEY_INVALID' }] } }, 'KEY_INVALID'],
  [400, { error: { message: 'API key not valid. Please pass a valid API key.' } }, 'KEY_INVALID'],
  [400, { error: { message: 'Invalid JSON payload' } }, 'UNKNOWN'],
  [400, null, 'UNKNOWN'],
  [401, {}, 'KEY_INVALID'],
  [403, {}, 'KEY_INVALID'],
  [404, {}, 'UNKNOWN'],
  [429, { error: { status: 'RESOURCE_EXHAUSTED' } }, 'QUOTA_EXCEEDED'],
  [500, {}, 'UNKNOWN'],
  [503, {}, 'UNKNOWN'],
])('status %i dengan badan %j menjadi %s', async (status, body, code) => {
  fetchMock.mockResolvedValue(reply(status, body))

  await expect(testApiKey(KEY)).rejects.toMatchObject({ code })
})

it('kegagalan jaringan menjadi OFFLINE tanpa membawa pesan asli', async () => {
  fetchMock.mockRejectedValue(new TypeError(`Network request failed ${KEY}`))

  await expect(testApiKey(KEY)).rejects.toMatchObject({ code: 'OFFLINE', message: 'OFFLINE' })
})

it('menyerah tepat setelah 30 detik tanpa jawaban', async () => {
  jest.useFakeTimers()
  fetchMock.mockImplementation(
    (_url: string, { signal }: RequestInit) =>
      new Promise((_, reject) => {
        signal?.addEventListener('abort', () => reject(new Error('Aborted')))
      }),
  )
  const onFailure = jest.fn()
  const pending = testApiKey(KEY).catch(onFailure)

  await jest.advanceTimersByTimeAsync(29_999)
  expect(onFailure).not.toHaveBeenCalled()

  await jest.advanceTimersByTimeAsync(1)
  await pending
  expect(onFailure.mock.calls[0][0]).toMatchObject({ code: 'TIMEOUT' })
})
