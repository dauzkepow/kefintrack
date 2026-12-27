/** Kategori bawaan (PRD F-01), berurutan seperti di PRD. */
import type { TransactionType } from '@/lib/validate-transaction'

/** Satu kategori bawaan. `systemKey` terisi berarti tidak bisa dihapus. */
type DefaultCategory = {
  name: string
  type: Exclude<TransactionType, 'transfer'>
  systemKey?: 'other' | 'admin_fee'
}

export const DEFAULT_CATEGORIES: readonly DefaultCategory[] = [
  { name: 'Makan dan minum', type: 'expense' },
  { name: 'Belanja', type: 'expense' },
  { name: 'Transportasi', type: 'expense' },
  { name: 'Tagihan', type: 'expense' },
  { name: 'Kesehatan', type: 'expense' },
  { name: 'Biaya admin', type: 'expense', systemKey: 'admin_fee' },
  { name: 'Lainnya', type: 'expense', systemKey: 'other' },
  { name: 'Gaji', type: 'income' },
  { name: 'Bonus', type: 'income' },
  { name: 'Lainnya', type: 'income', systemKey: 'other' },
]
