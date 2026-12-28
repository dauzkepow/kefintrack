/** Isi layar detail transaksi (DESIGN L-08). Fungsi murni. */
import { FORM_TEXT, DETAIL_TEXT, SOURCE_TEXT } from '@/constants/texts'
import { formatDate, formatTime } from '@/lib/date-time'
import { formatRupiah } from '@/lib/money'
import type { TransactionWithCategory } from '@/services/transactions'

/** Satu baris detail: nama isian dan isinya. */
export type DetailRow = { label: string; value: string }

/**
 * Menyusun baris detail; isian yang kosong tidak ikut. Nominal baru ditulis bila ada biaya,
 * karena jumlah besar di atasnya sudah termasuk biaya.
 *
 * @param transaction transaksi beserta nama kategorinya.
 * @param now waktu sekarang (epoch ms), untuk "Hari ini" dan "Kemarin".
 * @returns baris berurutan sesuai DESIGN.
 */
export function describeDetail(transaction: TransactionWithCategory, now: number): DetailRow[] {
  const { amount, fee, occurredAt, store, note, categoryName, source } = transaction
  const hasFee = fee > 0
  const rows: { label: string; value: string | null }[] = [
    { label: FORM_TEXT.category, value: categoryName },
    { label: FORM_TEXT.store, value: store },
    { label: FORM_TEXT.note, value: note },
    {
      label: FORM_TEXT.dateTime,
      value: `${formatDate(occurredAt, now)}, ${formatTime(occurredAt)}`,
    },
    { label: FORM_TEXT.amount, value: hasFee ? formatRupiah(amount) : null },
    { label: FORM_TEXT.fee, value: hasFee ? formatRupiah(fee) : null },
    { label: DETAIL_TEXT.source, value: SOURCE_TEXT[source] },
  ]
  return rows.filter((row): row is DetailRow => Boolean(row.value))
}
