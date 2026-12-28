/** Kategori bawaan (PRD F-01), berurutan seperti di PRD. */
import type { CategorySystemKey, CategoryType } from '@/lib/category-types'

/** Satu kategori bawaan. `systemKey` terisi berarti tidak bisa dihapus. */
type DefaultCategory = {
  name: string
  type: CategoryType
  systemKey?: CategorySystemKey
}

export const DEFAULT_CATEGORIES = [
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
] as const satisfies readonly DefaultCategory[]

/** Nama salah satu kategori bawaan. */
export type DefaultCategoryName = (typeof DEFAULT_CATEGORIES)[number]['name']
