/**
 * Pemeriksaan jawaban Gemini untuk scan nota (API.md bagian 5). Jawabannya data luar yang tidak
 * dipercaya: apa pun yang bentuknya salah dibuang, bukan ditebak.
 */
import { hasVisibleText } from '@/lib/category-name'
import { withDate } from '@/lib/date-time'
import { MAX_AMOUNT, NOTE_MAX_LENGTH, STORE_MAX_LENGTH } from '@/lib/validate-transaction'

/** Isi nota yang sudah aman dipakai form. */
export type Receipt = {
  /** `null` berarti total tidak terbaca atau foto bukan nota. */
  amount: number | null
  store: string
  note: string
  occurredAt: number
}

// Tahun di bawah ini hampir pasti salah baca, bukan nota yang benar-benar setua itu.
const MIN_RECEIPT_YEAR = 2000
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/
// Separuh pasangan surogat yang tertinggal setelah teks dipotong.
const BROKEN_SURROGATE = /[\uD800-\uDBFF]$/

/**
 * Hasil bila tidak ada yang bisa dipakai dari nota.
 *
 * @param now waktu sekarang, epoch ms.
 * @returns total kosong, teks kosong, tanggal hari ini.
 */
export function createEmptyReceipt(now: number): Receipt {
  return { amount: null, store: '', note: '', occurredAt: now }
}

/**
 * Menerima total hanya bila berupa rupiah bulat yang boleh disimpan.
 *
 * @param value nilai `total` apa adanya.
 * @returns nominal, atau `null`.
 */
function toAmount(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value)) return null
  return value > 0 && value <= MAX_AMOUNT ? value : null
}

/**
 * Merapikan teks toko atau keterangan menjadi satu baris yang muat di isian.
 *
 * @param value nilai apa adanya.
 * @param maxLength batas karakter isian.
 * @returns teks rapi; kosong bila bukan teks atau tidak ada yang tampak.
 */
function toLine(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return ''
  const line = value.replace(/\s+/g, ' ').trim()
  if (!hasVisibleText(line)) return ''
  return line.slice(0, maxLength).replace(BROKEN_SURROGATE, '').trim()
}

/**
 * Membaca tanggal nota; jamnya mengikuti jam sekarang karena nota tidak diminta jamnya.
 *
 * @param value nilai `date` apa adanya, diharapkan `YYYY-MM-DD`.
 * @param now waktu sekarang, epoch ms.
 * @returns epoch ms; `now` bila kosong, tidak sah, terlalu lama, atau di masa depan.
 */
function toOccurredAt(value: unknown, now: number): number {
  const match = typeof value === 'string' ? ISO_DATE.exec(value) : null
  if (!match) return now
  const [year, month, day] = match.slice(1).map(Number)
  const picked = new Date(year, month - 1, day)
  // Kalender menggeser 30 Februari ke Maret, jadi hasilnya dicocokkan lagi.
  const isRealDate = picked.getMonth() === month - 1 && picked.getDate() === day
  if (!isRealDate || year < MIN_RECEIPT_YEAR) return now
  const occurredAt = withDate(now, picked)
  return occurredAt > now ? now : occurredAt
}

/**
 * Membaca teks JSON menjadi objek.
 *
 * @param text teks jawaban.
 * @returns objek, atau objek kosong bila bukan objek JSON.
 */
function parseObject(text: unknown): Record<string, unknown> {
  if (typeof text !== 'string') return {}
  try {
    const value: unknown = JSON.parse(text)
    return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

/**
 * Mengubah jawaban Gemini menjadi isi nota yang aman.
 *
 * @param text teks dari `candidates[0].content.parts[0].text`, belum diperiksa.
 * @param now waktu sekarang, epoch ms.
 * @returns isi nota; kosong seluruhnya bila bukan nota atau jawabannya rusak.
 */
export function parseReceipt(text: unknown, now: number): Receipt {
  const answer = parseObject(text)
  if (answer.isReceipt !== true) return createEmptyReceipt(now)
  return {
    amount: toAmount(answer.total),
    store: toLine(answer.store, STORE_MAX_LENGTH),
    note: toLine(answer.description, NOTE_MAX_LENGTH),
    occurredAt: toOccurredAt(answer.date, now),
  }
}
