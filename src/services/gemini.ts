/**
 * Klien Gemini (API.md bagian 5). Satu-satunya pintu ke Gemini. API key hanya dikirim lewat header,
 * tidak pernah ditaruh di URL atau log, dan error asli dibuang karena bisa memuat key.
 */
import { GEMINI_MODEL } from '@/constants/gemini'
import { AppError, type ErrorCode } from '@/lib/errors'
import { cleanApiKey, validateApiKey } from '@/lib/validate-api-key'

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`
const TIMEOUT_MS = 30_000

// Teks sependek mungkin agar tes hampir tidak memakai kuota.
const TEST_BODY = { contents: [{ role: 'user', parts: [{ text: 'Halo' }] }] }

const HTTP_BAD_REQUEST = 400
const KEY_REJECTED_STATUSES = [401, 403]
const HTTP_TOO_MANY_REQUESTS = 429

/** Bentuk badan error Google yang dipakai; semua opsional karena tidak boleh dipercaya. */
type GeminiErrorBody = {
  error?: { message?: string; details?: { reason?: string }[] }
}

/**
 * Memeriksa apakah 400 disebabkan API key, bukan bentuk permintaan.
 *
 * @param response jawaban 400; efek samping: membaca badannya.
 * @returns `true` bila Gemini menyebut API key sebagai alasan.
 */
async function isKeyRejection(response: Response): Promise<boolean> {
  try {
    const { error } = (await response.json()) as GeminiErrorBody
    const hasKeyReason = error?.details?.some(({ reason }) => reason?.startsWith('API_KEY'))
    return Boolean(hasKeyReason) || Boolean(error?.message?.includes('API key'))
  } catch {
    return false
  }
}

/**
 * Memetakan jawaban gagal ke kode error.
 *
 * @param response jawaban selain 2xx.
 * @returns `KEY_INVALID`, `QUOTA_EXCEEDED`, atau `UNKNOWN`.
 */
async function toFailureCode(response: Response): Promise<ErrorCode> {
  if (response.status === HTTP_TOO_MANY_REQUESTS) return 'QUOTA_EXCEEDED'
  if (KEY_REJECTED_STATUSES.includes(response.status)) return 'KEY_INVALID'
  if (response.status === HTTP_BAD_REQUEST && (await isKeyRejection(response))) return 'KEY_INVALID'
  return 'UNKNOWN'
}

/**
 * Mengirim satu permintaan ke Gemini dengan batas 30 detik.
 *
 * @param apiKey key yang sudah bersih.
 * @param body badan permintaan `generateContent`.
 * @param signal pembatalan oleh pemanggil; yang sudah batal tidak dikirim sama sekali.
 * @returns badan jawaban 2xx yang belum diperiksa, atau `null` bila bukan JSON. Efek samping:
 *   permintaan jaringan.
 * @throws `AppError` berkode `OFFLINE`, `TIMEOUT`, `KEY_INVALID`, `QUOTA_EXCEEDED`, atau
 *   `UNKNOWN` (termasuk dibatalkan pemanggil).
 */
async function postToGemini(apiKey: string, body: object, signal?: AbortSignal): Promise<unknown> {
  if (signal?.aborted) throw new AppError('UNKNOWN')
  // `AbortSignal.timeout` belum tentu ada di Hermes, jadi pewaktu dipasang sendiri.
  const controller = new AbortController()
  let isTimedOut = false
  const timer = setTimeout(() => {
    isTimedOut = true
    controller.abort()
  }, TIMEOUT_MS)
  const cancel = () => controller.abort()
  signal?.addEventListener('abort', cancel)
  try {
    const response = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    if (!response.ok) throw new AppError(await toFailureCode(response))
    const payload: unknown = await response.json().catch(() => null)
    // Badan yang putus karena batas waktu atau pembatalan bukan jawaban kosong.
    if (controller.signal.aborted) throw new AppError('UNKNOWN')
    return payload
  } catch (error) {
    // Diperiksa lebih dulu: pembatalan saat membaca badan error juga berarti waktu habis.
    if (isTimedOut) throw new AppError('TIMEOUT')
    if (signal?.aborted) throw new AppError('UNKNOWN')
    if (error instanceof AppError) throw error
    // `fetch` hanya melempar sendiri bila permintaan tidak sampai ke server.
    throw new AppError('OFFLINE')
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', cancel)
  }
}

/**
 * Mengambil satu properti dari data luar tanpa mempercayai bentuknya.
 *
 * @param value nilai apa pun.
 * @param key nama properti atau indeks.
 * @returns isi properti, atau `undefined` bila `value` bukan objek.
 */
function readProperty(value: unknown, key: string | number): unknown {
  if (typeof value !== 'object' || value === null) return undefined
  return (value as Record<string | number, unknown>)[key]
}

/** Isi satu permintaan yang jawabannya harus berbentuk JSON. */
export type JsonRequest = {
  instruction: string
  parts: object[]
  schema: object
}

/**
 * Meminta jawaban JSON berskema.
 *
 * @param apiKey key tersimpan.
 * @param request instruksi sistem, bagian pesan pengguna, dan skema jawaban.
 * @param signal pembatalan oleh pemanggil.
 * @returns teks di `candidates[0].content.parts[0].text` apa adanya (`unknown`); pemanggil wajib
 *   memeriksanya. Efek samping: satu permintaan jaringan.
 * @throws sama dengan `postToGemini`.
 */
export async function generateJson(
  apiKey: string,
  { instruction, parts, schema }: JsonRequest,
  signal?: AbortSignal,
): Promise<unknown> {
  const body = {
    systemInstruction: { parts: [{ text: instruction }] },
    contents: [{ role: 'user', parts }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: schema },
  }
  const payload = await postToGemini(apiKey, body, signal)
  const candidate = readProperty(readProperty(payload, 'candidates'), 0)
  const answer = readProperty(readProperty(readProperty(candidate, 'content'), 'parts'), 0)
  return readProperty(answer, 'text')
}

/**
 * Memastikan API key diterima Gemini (PRD F-04.8 dan F-04.9).
 *
 * @param key API key apa adanya dari isian.
 * @returns selesai bila diterima; efek samping: satu permintaan jaringan.
 * @throws `AppError('KEY_MISSING')` atau `AppError('KEY_INVALID')` sebelum jaringan dipakai bila
 *   bentuknya salah, selain itu sama dengan `postToGemini`.
 */
export async function testApiKey(key: string): Promise<void> {
  const errorCode = validateApiKey(key)
  if (errorCode) throw new AppError(errorCode, 'apiKey')
  await postToGemini(cleanApiKey(key), TEST_BODY)
}
