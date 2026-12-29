/** Test judul baris transaksi saat toko atau keterangan tidak tampak. */
import { describeTransaction } from '@/features/transaksi/describe-transaction'
import { createInitialValues, toTransactionInput } from '@/features/transaksi/form-values'
import type { TransactionWithCategory } from '@/services/transactions'

const ZERO_WIDTH = '\u200B\uFEFF '

const transaction = {
  type: 'expense',
  amount: 1000,
  fee: 0,
  occurredAt: 0,
  categoryName: 'Lainnya',
} as TransactionWithCategory

it.each([
  [ZERO_WIDTH, 'Bensin', 'Bensin'],
  [ZERO_WIDTH, ZERO_WIDTH, 'Lainnya'],
  ['Warung', 'Bensin', 'Warung'],
])('menganggap teks lebar nol kosong (toko %j, keterangan %j)', (store, note, title) => {
  expect(describeTransaction({ ...transaction, store, note }).title).toBe(title)
})

it('tidak menyimpan toko dan keterangan yang hanya karakter lebar nol', () => {
  const values = { ...createInitialValues(0), store: ZERO_WIDTH, note: ZERO_WIDTH }

  expect(toTransactionInput(values)).toMatchObject({ store: '', note: '' })
})
