/** Membaca foto nota lewat Gemini (PRD F-04). Tidak menulis apa pun ke database. */
import { RECEIPT_INSTRUCTION, RECEIPT_SCHEMA } from '@/constants/gemini'
import { AppError } from '@/lib/errors'
import { parseReceipt, type Receipt } from '@/lib/validate-receipt'
import { generateJson } from '@/services/gemini'
import { readPhotoBase64 } from '@/services/photos'
import { getApiKey } from '@/services/settings'

/**
 * Mengirim foto ke Gemini dan memeriksa jawabannya.
 *
 * @param photoUri foto sementara yang sudah dikecilkan.
 * @param signal pembatalan oleh pemanggil.
 * @returns isi nota. Jawaban 2xx yang rusak atau bukan nota menghasilkan isi kosong agar bisa
 *   diisi sendiri (API.md bagian 5). Efek samping: satu permintaan jaringan.
 * @throws `AppError` berkode `KEY_MISSING`, `KEY_INVALID`, `OFFLINE`, `TIMEOUT`,
 *   `QUOTA_EXCEEDED`, `DB_READ_FAILED`, atau `UNKNOWN` (error server lain, dibatalkan, atau foto
 *   tidak bisa dibaca).
 */
export async function readReceipt(photoUri: string, signal: AbortSignal): Promise<Receipt> {
  const apiKey = await getApiKey()
  if (!apiKey) throw new AppError('KEY_MISSING')
  const data = await readPhotoBase64(photoUri)
  const answer = await generateJson(
    apiKey,
    {
      instruction: RECEIPT_INSTRUCTION,
      parts: [{ inlineData: { mimeType: 'image/jpeg', data } }],
      schema: RECEIPT_SCHEMA,
    },
    signal,
  )
  return parseReceipt(answer, Date.now())
}
