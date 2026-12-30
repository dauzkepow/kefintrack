/** Isi form transaksi dan pengubahannya menjadi input service. Fungsi murni. */
import { hasVisibleText } from '@/lib/category-name'
import { toAmountValue } from '@/lib/money'
import type { Source, TransactionInput, TransactionType } from '@/lib/transaction-types'
import type { Receipt } from '@/lib/validate-receipt'
import type { TransactionWithCategory } from '@/services/transactions'

/** Isi form apa adanya. Nominal dan biaya berupa deretan angka agar bisa kosong. */
export type FormValues = {
  type: TransactionType
  amountDigits: string
  /** `undefined` berarti "Lainnya". */
  categoryId?: number
  note: string
  store: string
  occurredAt: number
  isFeeOpen: boolean
  feeDigits: string
}

/**
 * Menyusun nilai awal form (PRD F-01.2).
 *
 * @param now waktu sekarang, epoch ms.
 * @returns pengeluaran berkategori "Lainnya" pada waktu sekarang, isian lain kosong.
 */
export function createInitialValues(now: number): FormValues {
  return {
    type: 'expense',
    amountDigits: '',
    categoryId: undefined,
    note: '',
    store: '',
    occurredAt: now,
    isFeeOpen: false,
    feeDigits: '',
  }
}

/**
 * Menyusun isi form dari hasil scan nota: pengeluaran berkategori "Lainnya".
 *
 * @param receipt isi nota yang sudah diperiksa.
 * @returns isi form; nominal kosong bila total tidak terbaca.
 */
export function createValuesFromReceipt({ amount, store, note, occurredAt }: Receipt): FormValues {
  return {
    ...createInitialValues(occurredAt),
    amountDigits: amount === null ? '' : String(amount),
    store,
    note,
  }
}

/**
 * Menyusun isi form dari transaksi tersimpan.
 *
 * @param transaction transaksi beserta penanda kategorinya.
 * @returns isi form; isian biaya terbuka bila ada biaya.
 */
export function createValuesFrom(transaction: TransactionWithCategory): FormValues {
  const { type, amount, fee, categoryId, categorySystemKey, note, store, occurredAt } = transaction
  return {
    type,
    amountDigits: String(amount),
    // Pemilih kategori mengenali "Lainnya" sebagai `undefined`.
    categoryId: categorySystemKey === 'other' ? undefined : (categoryId ?? undefined),
    note: note ?? '',
    store: store ?? '',
    occurredAt,
    isFeeOpen: fee > 0,
    feeDigits: fee > 0 ? String(fee) : '',
  }
}

/**
 * Memeriksa apakah ada isian yang akan hilang bila form ditutup. Membuka isian biaya tanpa
 * mengisinya tidak dihitung.
 *
 * @param values isi form sekarang.
 * @param initial isi form saat dibuka.
 * @returns `true` bila ada yang berubah.
 */
export function hasChanges(values: FormValues, initial: FormValues): boolean {
  return (Object.keys(initial) as (keyof FormValues)[]).some(
    (key) => key !== 'isFeeOpen' && values[key] !== initial[key],
  )
}

/**
 * Mengosongkan teks yang tidak tampak sama sekali, misalnya hanya karakter lebar nol.
 *
 * @param text isi isian.
 * @returns teks apa adanya, atau kosong.
 */
function keepVisible(text: string): string {
  return hasVisibleText(text) ? text : ''
}

/**
 * Mengubah isi form menjadi input transaksi. Nominal kosong menjadi 0 agar ditolak validasi.
 *
 * @param values isi form.
 * @param source asal transaksi; saat ubah dipertahankan karena service mengganti seluruh isi.
 * @returns input untuk service, tanpa isian yang tersembunyi untuk jenisnya.
 */
export function toTransactionInput(
  values: FormValues,
  source: Source = 'manual',
): TransactionInput {
  const { type, occurredAt } = values
  return {
    type,
    occurredAt,
    amount: toAmountValue(values.amountDigits),
    fee: type === 'income' ? undefined : toAmountValue(values.feeDigits) || undefined,
    categoryId: type === 'transfer' ? undefined : values.categoryId,
    store: keepVisible(values.store),
    note: keepVisible(values.note),
    source,
  }
}
