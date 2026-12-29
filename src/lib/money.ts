/** Format uang rupiah untuk tampilan (DESIGN bagian 2.5). */
import type { TransactionType } from '@/lib/transaction-types'
import { MAX_AMOUNT } from '@/lib/validate-transaction'

// Posisi di antara dua angka yang sisa di kanannya berjumlah kelipatan tiga.
const THOUSANDS_BOUNDARY = /\B(?=(\d{3})+(?!\d))/g

// `MAX_AMOUNT` seluruhnya angka 9, jadi membatasi panjang sama dengan membatasi nilai.
const MAX_AMOUNT_DIGITS = String(MAX_AMOUNT).length

// Titik desimal gaya Inggris di ujung teks, misalnya "1500.50" atau titik yang baru diketik.
const DOT_DECIMAL_TAIL = /\.\d{0,2}(?=[^\d.]*$)/

// Satu jumlah format Indonesia, utuh dari awal sampai akhir: awalan "Rp"/"IDR" opsional,
// angka polos atau bertitik ribuan per tiga angka, lalu sen sesudah koma (atau ",-").
const PASTED_AMOUNT =
  /^\s*(?:(?:rp|idr)\.?\s*)?([1-9]\d{0,2}(?:\.\d{3})+|\d+)(,(?:\d{1,2}|-))?\s*$/i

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

/** Perubahan isian akibat satu tombol keyboard. */
type Keystroke = 'insert' | 'delete'

/**
 * Mengenali perubahan satu tombol: satu karakter disisipkan atau satu karakter dihapus.
 * Selain itu (tempelan, blok lalu ganti) perubahan tidak bisa dipercaya sebagai ketikan.
 * Parameter: `text` isi baru isian; `previous` isi sebelumnya.
 * Kembali: jenis tombolnya, atau `null` bila bukan satu tombol.
 */
function findKeystroke(text: string, previous: string): Keystroke | null {
  const shorterLength = Math.min(text.length, previous.length)
  let start = 0
  while (start < shorterLength && text[start] === previous[start]) start += 1
  let end = 0
  while (end < shorterLength - start && text.at(-1 - end) === previous.at(-1 - end)) end += 1

  const insertedLength = text.length - start - end
  const removedLength = previous.length - start - end
  if (insertedLength === 1 && removedLength === 0) return 'insert'
  if (insertedLength === 0 && removedLength === 1) return 'delete'
  return null
}

/**
 * Menyusun nilai isian dari bagian rupiah.
 * Parameter: `wholeText` teks rupiah, selain angka diabaikan; `hasDecimal` apakah ada bagian
 * sen; `previousDigits` nilai isian sebelumnya.
 * Kembali: deretan angka, berakhiran koma bila ada sen; `previousDigits` bila melebihi
 * `MAX_AMOUNT`, karena memotong angka akan mengubah jumlah tanpa terlihat.
 */
function buildAmountDigits(wholeText: string, hasDecimal: boolean, previousDigits: string): string {
  const digits = wholeText.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
  if (digits.length > MAX_AMOUNT_DIGITS) return previousDigits
  return hasDecimal ? `${digits || '0'},` : digits
}

/**
 * Membaca perubahan satu tombol. Titik ribuan boleh belum pas di tengah mengetik.
 * Parameter: `text` isi baru isian; `previousDigits` nilai sebelumnya; `keystroke` jenisnya.
 * Kembali: nilai isian baru.
 */
function readKeystroke(text: string, previousDigits: string, keystroke: Keystroke): string {
  let decimalStart = text.indexOf(',')
  // Menghapus angka dari "1.500" menyisakan "1.50"; itu tetap titik ribuan, bukan sen.
  if (decimalStart < 0 && keystroke === 'insert') decimalStart = text.search(DOT_DECIMAL_TAIL)
  const wholeText = decimalStart < 0 ? text : text.slice(0, decimalStart)
  return buildAmountDigits(wholeText, decimalStart >= 0, previousDigits)
}

/**
 * Membaca tempelan: hanya diterima bila seluruhnya satu jumlah format Indonesia.
 * Parameter: `text` isi baru isian; `previousDigits` nilai sebelumnya.
 * Kembali: nilai isian baru, atau `previousDigits` bila tempelannya ambigu.
 */
function readPastedAmount(text: string, previousDigits: string): string {
  const match = PASTED_AMOUNT.exec(text)
  if (!match) return previousDigits
  const [, wholeText, decimalText] = match
  return buildAmountDigits(wholeText, decimalText !== undefined, previousDigits)
}

/**
 * Membersihkan isian nominal: hanya angka, tanpa nol di depan, dan tidak melebihi `MAX_AMOUNT`.
 * Jumlah tidak pernah diubah diam-diam: isian yang tidak bisa dibaca pasti ditolak.
 *
 * Sen tidak didukung (PRD F-01), jadi angka sesudah koma dibuang. Komanya sengaja disisakan
 * sebagai penanda: tanpa itu, angka yang diketik sesudah koma akan menempel ke rupiah dan
 * membesarkan jumlah. Menghapus koma membuat isian menerima angka lagi.
 *
 * Parameter: `text` isi isian apa adanya, hasil ketik atau tempel; `previousDigits` nilai
 * isian sebelumnya, untuk membedakan satu ketikan dari tempelan.
 * Kembali: deretan angka, boleh berakhiran koma, atau teks kosong. Baca nilainya lewat
 * `toAmountValue`.
 */
export function toAmountDigits(text: string, previousDigits = ''): string {
  if (text === '') return ''
  const keystroke = findKeystroke(text, formatThousands(previousDigits))
  return keystroke
    ? readKeystroke(text, previousDigits, keystroke)
    : readPastedAmount(text, previousDigits)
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

/**
 * Menulis total dengan tanda arah, kecuali nol: `Rp0` tidak bertanda (F-02.4).
 * Parameter: `amount` rupiah bulat, 0 atau lebih; `type` jenis transaksi.
 * Kembali: teks rupiah.
 */
export function formatDirectedRupiah(amount: number, type: TransactionType): string {
  return amount === 0 ? formatRupiah(amount) : formatSignedRupiah(amount, type)
}
