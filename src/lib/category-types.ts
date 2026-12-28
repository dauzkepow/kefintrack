/** Jenis dan penanda kategori, satu sumber untuk skema database dan kategori bawaan. */
import type { TransactionType } from '@/lib/transaction-types'

/** Semua jenis kategori. Pindah uang tidak punya kategori. */
export const CATEGORY_TYPES = ['income', 'expense'] as const satisfies readonly TransactionType[]

/** Semua penanda kategori sistem, yaitu kategori yang tidak bisa dihapus. */
export const CATEGORY_SYSTEM_KEYS = ['other', 'admin_fee'] as const

/** Jenis kategori. */
export type CategoryType = (typeof CATEGORY_TYPES)[number]

/** Penanda kategori sistem. */
export type CategorySystemKey = (typeof CATEGORY_SYSTEM_KEYS)[number]
