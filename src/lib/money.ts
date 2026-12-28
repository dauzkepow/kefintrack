/** Format uang rupiah untuk tampilan (DESIGN bagian 2.5). */
import type { TransactionType } from '@/lib/transaction-types'
import { MAX_AMOUNT } from '@/lib/validate-transaction'

// Posisi di antara dua angka yang sisa di kanannya berjumlah kelipatan tiga.
const THOUSANDS_BOUNDARY = /\B(?=(\d{3})+(?!\d))/g

// `MAX_AMOUNT` seluruhnya angka 9, jadi membatasi panjang sama dengan membatasi nilai.
const MAX_AMOUNT_DIGITS = String(MAX_AMOUNT).length

// Pengeluaran memakai tanda minus tipografis (U+2212), bukan tanda hubung, sesuai DESIGN.
const SIGN_BY_TYPE: Record<TransactionType, string> = {
  income: '+',
  expense: '−',
  transfer: '',
}

/**
 * Menulis nominal sebagai rupiah bertitik ribuan, misalnya `Rp1.500.000`.
 * Ditulis sendiri, bukan `toLocaleString`, agar hasilnya sama di semua HP dan di test.
 * Parameter: `amount` rupiah bulat, 0 atau lebih.
 * Kembali: teks rupiah tanpa tanda arah.
 */
export function formatRupiah(amount: number): string {
  return `Rp${formatThousands(String(amount))}`
}

/**
 * Memberi titik ribuan pada deretan angka, untuk isian nominal.
 * Parameter: `digits` angka tanpa pemisah; boleh kosong.
 * Kembali: angka bertitik ribuan, misalnya `1.500.000`.
 */
export function formatThousands(digits: string): string {
  return digits.replace(THOUSANDS_BOUNDARY, '.')
}

/**
 * Membersihkan ketikan di isian nominal: hanya angka, tanpa nol di depan, dan tidak melebihi
 * `MAX_AMOUNT`.
 * Parameter: `text` isi isian apa adanya, termasuk titik ribuan.
 * Kembali: deretan angka, atau teks kosong.
 */
export function toAmountDigits(text: string): string {
  return text
    .replace(/\D/g, '')
    .replace(/^0+(?=\d)/, '')
    .slice(0, MAX_AMOUNT_DIGITS)
}

/**
 * Menulis nominal transaksi dengan tanda arah uang.
 * Parameter: `amount` rupiah bulat, 0 atau lebih; `type` jenis transaksi.
 * Kembali: `+Rp…` untuk pemasukan, `−Rp…` untuk pengeluaran, tanpa tanda untuk pindah uang.
 */
export function formatSignedRupiah(amount: number, type: TransactionType): string {
  return `${SIGN_BY_TYPE[type]}${formatRupiah(amount)}`
}
