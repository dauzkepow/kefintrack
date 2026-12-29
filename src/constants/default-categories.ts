/** Kategori bawaan (PRD F-01), berurutan seperti di PRD. */
import type { CategoryIconKey, CategorySystemKey, CategoryType } from '@/lib/category-types'

/** Satu kategori bawaan. `systemKey` terisi berarti tidak bisa dihapus; `iconKey` ikonnya. */
type DefaultCategory = {
  name: string
  type: CategoryType
  systemKey?: CategorySystemKey
  iconKey?: CategoryIconKey
}

export const DEFAULT_CATEGORIES = [
  { name: 'Makan dan minum', type: 'expense', iconKey: 'food' },
  { name: 'Belanja', type: 'expense', iconKey: 'shopping' },
  { name: 'Transportasi', type: 'expense', iconKey: 'transport' },
  { name: 'Tagihan', type: 'expense', iconKey: 'bills' },
  { name: 'Kesehatan', type: 'expense', iconKey: 'health' },
  { name: 'Biaya admin', type: 'expense', systemKey: 'admin_fee' },
  { name: 'Lainnya', type: 'expense', systemKey: 'other' },
  { name: 'Gaji', type: 'income', iconKey: 'salary' },
  { name: 'Bonus', type: 'income', iconKey: 'bonus' },
  { name: 'Lainnya', type: 'income', systemKey: 'other' },
] as const satisfies readonly DefaultCategory[]
