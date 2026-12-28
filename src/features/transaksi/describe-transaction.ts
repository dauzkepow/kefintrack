/** Isi teks satu baris daftar transaksi (DESIGN L-05). */
import { TRANSACTION_LIST_TEXT, TYPE_TEXT } from '@/constants/texts'
import { formatTime } from '@/lib/date-time'
import { formatRupiah, formatSignedRupiah } from '@/lib/money'
import type { TransactionWithCategory } from '@/services/transactions'

const DETAIL_SEPARATOR = ' · '

/**
 * Menyusun tiga teks baris transaksi.
 *
 * @param transaction transaksi beserta nama kategorinya.
 * @returns `title` toko, keterangan, atau kategori; `detail` kategori, jam, dan biaya;
 *   `amount` jumlah bertanda, sudah termasuk biaya.
 */
export function describeTransaction(transaction: TransactionWithCategory) {
  const { type, amount, fee, occurredAt, store, note, categoryName } = transaction
  // Pindah uang tidak punya kategori, jadi jenisnya yang ditulis.
  const category = categoryName ?? TYPE_TEXT[type]
  const details = [category, formatTime(occurredAt)]
  if (fee > 0) details.push(`${TRANSACTION_LIST_TEXT.feeIncluded} ${formatRupiah(fee)}`)

  return {
    title: store ?? note ?? category,
    detail: details.join(DETAIL_SEPARATOR),
    amount: formatSignedRupiah(amount + fee, type),
  }
}
