/** Bentuk input transaksi (API.md bagian 1) dan aturan batasnya (PRD F-01). */
import type { ErrorCode } from '@/lib/errors'

export const MAX_AMOUNT = 999_999_999_999
export const STORE_MAX_LENGTH = 100
export const NOTE_MAX_LENGTH = 200

/** Jenis transaksi. */
export type TransactionType = 'expense' | 'income' | 'transfer'

/** Asal transaksi. */
export type Source = 'manual' | 'scan' | 'notification'

/** Data satu transaksi sebelum disimpan. Uang dalam rupiah bulat, waktu dalam epoch ms. */
export type TransactionInput = {
  type: TransactionType
  amount: number
  fee?: number
  occurredAt: number
  categoryId?: number
  store?: string
  note?: string
  source: Source
  photoFile?: string
}

/**
 * Memeriksa nominal: wajib, rupiah bulat, 1 sampai `MAX_AMOUNT`.
 * Parameter: `amount` nominal; isian kosong datang sebagai 0 atau `NaN`.
 * Kembali: kode error, atau `null` bila sah.
 */
function validateAmount(amount: number): ErrorCode | null {
  if (Number.isNaN(amount) || amount <= 0) return 'AMOUNT_REQUIRED'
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
 * Memeriksa panjang toko dan keterangan.
 * Parameter: `input` transaksi.
 * Kembali: kode error, atau `null` bila sah.
 */
function validateTextLengths({ store = '', note = '' }: TransactionInput): ErrorCode | null {
  // Diukur setelah dipangkas, sama dengan teks yang nanti disimpan service.
  const isTooLong = store.trim().length > STORE_MAX_LENGTH || note.trim().length > NOTE_MAX_LENGTH
  // API.md belum punya kode khusus teks kepanjangan; isian di layar yang mencegahnya.
  return isTooLong ? 'UNKNOWN' : null
}

/**
 * Memeriksa satu transaksi sebelum disimpan. Dipakai form, lalu diulang oleh service.
 * Parameter: `input` transaksi; `now` waktu sekarang (epoch ms), diberikan pemanggil agar
 * fungsi tetap murni.
 * Kembali: kode error pertama yang ditemukan (nominal, biaya, waktu, teks), atau `null`.
 */
export function validateTransaction(input: TransactionInput, now: number): ErrorCode | null {
  return (
    validateAmount(input.amount) ??
    validateFee(input) ??
    validateOccurredAt(input.occurredAt, now) ??
    validateTextLengths(input)
  )
}
