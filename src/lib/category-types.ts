/** Jenis dan penanda kategori, satu sumber untuk skema database dan kategori bawaan. */
import type { TransactionType } from '@/lib/transaction-types'

/** Semua jenis kategori. Pindah uang tidak punya kategori. */
export const CATEGORY_TYPES = ['income', 'expense'] as const satisfies readonly TransactionType[]

/** Semua penanda kategori sistem, yaitu kategori yang tidak bisa dihapus. */
export const CATEGORY_SYSTEM_KEYS = ['other', 'admin_fee'] as const

/** Penanda ikon kategori bawaan, agar ikon tetap ada walau namanya diganti. */
export const CATEGORY_ICON_KEYS = [
  'food',
  'shopping',
  'transport',
  'bills',
  'health',
  'salary',
  'bonus',
] as const

/** Penanda ikon kategori bawaan. */
export type CategoryIconKey = (typeof CATEGORY_ICON_KEYS)[number]

/** Jenis kategori. */
export type CategoryType = (typeof CATEGORY_TYPES)[number]

/** Penanda kategori sistem. */
export type CategorySystemKey = (typeof CATEGORY_SYSTEM_KEYS)[number]

/**
 * Memeriksa kategori boleh diganti nama. "Lainnya" tidak boleh, karena teks aplikasi
 * menyebutnya dengan nama itu.
 *
 * @param systemKey penanda sistem kategori.
 * @returns `true` bila boleh.
 */
export function canRenameCategory(systemKey: CategorySystemKey | null): boolean {
  return systemKey !== 'other'
}

/**
 * Memeriksa kategori boleh dihapus. Kategori sistem ("Lainnya", "Biaya admin") tidak boleh.
 *
 * @param systemKey penanda sistem kategori.
 * @returns `true` bila boleh.
 */
export function canDeleteCategory(systemKey: CategorySystemKey | null): boolean {
  return systemKey === null
}
