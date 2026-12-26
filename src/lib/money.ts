/** Format uang rupiah untuk tampilan (DESIGN bagian 2.5). */
import type { TransactionType } from '@/lib/validate-transaction'

// Posisi di antara dua angka yang sisa di kanannya berjumlah kelipatan tiga.
const THOUSANDS_BOUNDARY = /\B(?=(\d{3})+(?!\d))/g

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
  return `Rp${String(amount).replace(THOUSANDS_BOUNDARY, '.')}`
}

/**
 * Menulis nominal transaksi dengan tanda arah uang.
 * Parameter: `amount` rupiah bulat, 0 atau lebih; `type` jenis transaksi.
 * Kembali: `+Rp…` untuk pemasukan, `−Rp…` untuk pengeluaran, tanpa tanda untuk pindah uang.
 */
export function formatSignedRupiah(amount: number, type: TransactionType): string {
  return `${SIGN_BY_TYPE[type]}${formatRupiah(amount)}`
}
