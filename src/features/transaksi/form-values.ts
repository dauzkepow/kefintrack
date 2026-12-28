/** Isi form transaksi dan pengubahannya menjadi input service. Fungsi murni. */
import type { TransactionInput, TransactionType } from '@/lib/transaction-types'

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
 * @returns input untuk `createTransaction`, tanpa isian yang tersembunyi untuk jenisnya.
 */
export function toTransactionInput(values: FormValues): TransactionInput {
  const { type, occurredAt } = values
  return {
    type,
    occurredAt,
    amount: Number(values.amountDigits),
    fee: type === 'income' ? undefined : Number(values.feeDigits) || undefined,
    categoryId: type === 'transfer' ? undefined : values.categoryId,
    store: values.store,
    note: values.note,
    source: 'manual',
  }
}
