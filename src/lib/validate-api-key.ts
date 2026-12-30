/** Aturan API key Gemini yang boleh disimpan (PRD F-04.9). Fungsi murni. */
import { hasVisibleText } from '@/lib/category-name'
import type { ErrorCode } from '@/lib/errors'

// Hanya ASCII tampak (tanpa spasi): key dikirim sebagai header HTTP.
const VISIBLE_ASCII_ONLY = /^[\x21-\x7E]+$/
// Kutip dan `=` hanya muncul bila yang tersalin `"..."` atau baris `GEMINI_API_KEY=...`.
const COPY_LEFTOVERS = /["'`=]/

/**
 * Membuang spasi dan baris baru yang ikut tersalin saat menempel. Karakter lain tidak diubah,
 * agar key yang rusak ditolak, bukan diperbaiki diam-diam.
 *
 * @param key isian apa adanya.
 * @returns key tanpa spasi dan baris baru.
 */
export function cleanApiKey(key: string): string {
  return key.replace(/\s/g, '')
}

/**
 * Memeriksa bentuk API key. Benar tidaknya hanya bisa dipastikan oleh Gemini.
 *
 * @param key isian apa adanya.
 * @returns `'KEY_MISSING'` bila tidak ada yang tampak, `'KEY_INVALID'` bila memuat karakter di
 *   luar ASCII tampak (misalnya kutip pintar atau karakter lebar nol), tanda kutip, atau `=`;
 *   `null` bila sah.
 */
export function validateApiKey(key: string): ErrorCode | null {
  if (!hasVisibleText(key)) return 'KEY_MISSING'
  const cleaned = cleanApiKey(key)
  const isWellFormed = VISIBLE_ASCII_ONLY.test(cleaned) && !COPY_LEFTOVERS.test(cleaned)
  return isWellFormed ? null : 'KEY_INVALID'
}
