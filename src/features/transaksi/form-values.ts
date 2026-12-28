/** Isi form transaksi dan pengubahannya menjadi input service. Fungsi murni. */
import type { Source, TransactionInput, TransactionType } from '@/lib/transaction-types'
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
    amount: Number(values.amountDigits),
    fee: type === 'income' ? undefined : Number(values.feeDigits) || undefined,
    categoryId: type === 'transfer' ? undefined : values.categoryId,
    store: values.store,
    note: values.note,
    source,
  }
}
