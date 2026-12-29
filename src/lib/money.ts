/** Format uang rupiah untuk tampilan (DESIGN bagian 2.5). */
import type { TransactionType } from '@/lib/transaction-types'
import { MAX_AMOUNT } from '@/lib/validate-transaction'

// Posisi di antara dua angka yang sisa di kanannya berjumlah kelipatan tiga.
const THOUSANDS_BOUNDARY = /\B(?=(\d{3})+(?!\d))/g

// `MAX_AMOUNT` seluruhnya angka 9, jadi membatasi panjang sama dengan membatasi nilai.
const MAX_AMOUNT_DIGITS = String(MAX_AMOUNT).length

// Titik desimal gaya Inggris di ujung teks, misalnya "1500.50" atau titik yang baru diketik.
const DOT_DECIMAL_TAIL = /\.\d{0,2}(?=[^\d.]*$)/

// Lambang atau kode mata uang di depan angka, misalnya "Rp. " atau "IDR ".
const CURRENCY_PREFIX = /^[^\d,.]*[a-z]+\.?\s*/i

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
 * Parameter: `digits` angka tanpa titik ribuan; boleh kosong atau berakhiran koma.
 * Kembali: angka bertitik ribuan, misalnya `1.500.000`.
 */
export function formatThousands(digits: string): string {
  return digits.replace(THOUSANDS_BOUNDARY, '.')
}

/**
 * Memeriksa `text` adalah `previous` yang satu bagiannya dihapus, misalnya akibat tombol hapus.
 * Parameter: `text` isi baru isian; `previous` isi sebelumnya.
 * Kembali: `true` bila hanya ada penghapusan.
 */
function isDeletion(text: string, previous: string): boolean {
  if (text.length >= previous.length) return false
  let start = 0
  while (start < text.length && text[start] === previous[start]) start += 1
  return previous.endsWith(text.slice(start))
}

/**
 * Mencari awal bagian sen: koma pertama, atau titik di akhir yang diikuti paling banyak dua
 * angka (titik ribuan selalu diikuti tiga angka).
 * Parameter: `text` isi baru isian; `previous` isi sebelumnya.
 * Kembali: posisinya, atau -1 bila tidak ada.
 */
function findDecimalStart(text: string, previous: string): number {
  const comma = text.indexOf(',')
  if (comma >= 0) return comma
  // Menghapus angka dari "1.500" menyisakan "1.50"; itu tetap titik ribuan, bukan sen.
  return isDeletion(text, previous) ? -1 : text.search(DOT_DECIMAL_TAIL)
}

/**
 * Membersihkan isian nominal: hanya angka, tanpa nol di depan, dan tidak melebihi `MAX_AMOUNT`.
 *
 * Sen tidak didukung (PRD F-01), jadi angka sesudah pemisah desimal ditolak. Komanya sengaja
 * disisakan sebagai penanda: tanpa itu, angka yang diketik sesudah koma akan menempel ke
 * rupiah dan membesarkan jumlah. Menghapus koma membuat isian menerima angka lagi.
 *
 * Parameter: `text` isi isian apa adanya, hasil ketik atau tempel; `previousDigits` nilai
 * isian sebelumnya, untuk membedakan penghapusan dari tempelan.
 * Kembali: deretan angka, boleh berakhiran koma, atau teks kosong. Baca nilainya lewat
 * `toAmountValue`.
 */
export function toAmountDigits(text: string, previousDigits = ''): string {
  // Awalan seperti "Rp." dibuang dulu agar titiknya tidak dikira pemisah desimal.
  const amountText = text.replace(CURRENCY_PREFIX, '')
  const decimalStart = findDecimalStart(amountText, formatThousands(previousDigits))
  const wholeText = decimalStart < 0 ? amountText : amountText.slice(0, decimalStart)
  const digits = wholeText
    .replace(/\D/g, '')
    .replace(/^0+(?=\d)/, '')
    .slice(0, MAX_AMOUNT_DIGITS)
  return decimalStart < 0 ? digits : `${digits || '0'},`
}

/**
 * Membaca rupiah bulat dari nilai isian nominal.
 * Parameter: `digits` hasil `toAmountDigits`.
 * Kembali: rupiah; 0 bila kosong.
 */
export function toAmountValue(digits: string): number {
  return Number.parseInt(digits, 10) || 0
}

/**
 * Menulis nominal transaksi dengan tanda arah uang.
 * Parameter: `amount` rupiah bulat, 0 atau lebih; `type` jenis transaksi.
 * Kembali: `+Rp…` untuk pemasukan, `−Rp…` untuk pengeluaran, tanpa tanda untuk pindah uang.
 */
export function formatSignedRupiah(amount: number, type: TransactionType): string {
  return `${SIGN_BY_TYPE[type]}${formatRupiah(amount)}`
}
