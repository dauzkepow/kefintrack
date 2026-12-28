/** Aturan batas input transaksi (PRD F-01). */
import type { ErrorCode } from '@/lib/errors'
import {
  TRANSACTION_SOURCES,
  TRANSACTION_TYPES,
  type TransactionInput,
} from '@/lib/transaction-types'

export const MAX_AMOUNT = 999_999_999_999
export const STORE_MAX_LENGTH = 100
export const NOTE_MAX_LENGTH = 200

/**
 * Memeriksa nominal: wajib, rupiah bulat, 1 sampai `MAX_AMOUNT`.
 * Parameter: `amount` nominal; isian kosong datang sebagai 0 atau `NaN`, dan data dari luar
 * bisa berupa `undefined` atau `null`.
 * Kembali: kode error, atau `null` bila sah.
 */
function validateAmount(amount: number): ErrorCode | null {
  // `!amount` sekaligus menangkap 0, `NaN`, `undefined`, dan `null`.
  if (!amount || amount <= 0) return 'AMOUNT_REQUIRED'
  if (amount > MAX_AMOUNT) return 'AMOUNT_TOO_LARGE'
  return Number.isInteger(amount) ? null : 'UNKNOWN'
}

/**
 * Memeriksa biaya: opsional, rupiah bulat, 0 sampai `MAX_AMOUNT`.
 * Parameter: `input` transaksi.
 * Kembali: kode error, atau `null` bila sah.
 */
function validateFee({ type, fee = 0 }: TransactionInput): ErrorCode | null {
  // Biaya pemasukan tidak ditolak karena service selalu memaksanya menjadi 0 (API.md bagian 3).
  if (type === 'income') return null
  if (fee > MAX_AMOUNT) return 'AMOUNT_TOO_LARGE'
  return Number.isInteger(fee) && fee >= 0 ? null : 'UNKNOWN'
}

/**
 * Memeriksa waktu transaksi tidak melebihi sekarang.
 * Parameter: `occurredAt` waktu transaksi; `now` waktu sekarang, keduanya epoch ms.
 * Kembali: kode error, atau `null` bila sah.
 */
function validateOccurredAt(occurredAt: number, now: number): ErrorCode | null {
  if (occurredAt > now) return 'DATE_IN_FUTURE'
  return Number.isInteger(occurredAt) ? null : 'UNKNOWN'
}

/**
 * Memeriksa satu isian teks opsional. Tipenya `unknown` karena data dari luar (Gemini, file
 * backup) bisa berisi `null` atau bukan teks.
 * Parameter: `value` isi isian; `maxLength` batas karakter.
 * Kembali: kode error, atau `null` bila sah atau kosong.
 */
function validateText(value: unknown, maxLength: number): ErrorCode | null {
  if (value === undefined || value === null) return null
  // API.md belum punya kode khusus teks yang salah bentuk atau kepanjangan.
  if (typeof value !== 'string') return 'UNKNOWN'
  // Diukur setelah dipangkas, sama dengan teks yang nanti disimpan service.
  return value.trim().length > maxLength ? 'UNKNOWN' : null
}

/**
 * Memeriksa jenis dan asal transaksi termasuk nilai yang dikenal.
 * Parameter: `input` transaksi.
 * Kembali: kode error, atau `null` bila sah.
 */
function validateKinds({ type, source }: TransactionInput): ErrorCode | null {
  const isKnown = TRANSACTION_TYPES.includes(type) && TRANSACTION_SOURCES.includes(source)
  return isKnown ? null : 'UNKNOWN'
}

/**
 * Memeriksa satu transaksi sebelum disimpan. Dipakai form, lalu diulang oleh service.
 * Parameter: `input` transaksi; `now` waktu sekarang (epoch ms), diberikan pemanggil agar
 * fungsi tetap murni.
 * Kembali: kode error pertama yang ditemukan (nominal, biaya, waktu, teks, jenis dan asal),
 * atau `null`.
 */
export function validateTransaction(input: TransactionInput, now: number): ErrorCode | null {
  return (
    validateAmount(input.amount) ??
    validateFee(input) ??
    validateOccurredAt(input.occurredAt, now) ??
    validateText(input.store, STORE_MAX_LENGTH) ??
    validateText(input.note, NOTE_MAX_LENGTH) ??
    // Paling akhir, agar error yang bisa diperbaiki pengguna dilaporkan lebih dulu.
    validateKinds(input)
  )
}
