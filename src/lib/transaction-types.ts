/** Jenis, sumber, dan bentuk input transaksi (API.md bagian 1), dipakai bersama semua lapisan. */

/** Semua jenis transaksi; berupa daftar agar bisa diperiksa saat aplikasi berjalan. */
export const TRANSACTION_TYPES = ['expense', 'income', 'transfer'] as const

/** Semua asal transaksi; berupa daftar agar bisa diperiksa saat aplikasi berjalan. */
export const TRANSACTION_SOURCES = ['manual', 'scan', 'notification'] as const

/** Jenis transaksi. */
export type TransactionType = (typeof TRANSACTION_TYPES)[number]

/** Asal transaksi. */
export type Source = (typeof TRANSACTION_SOURCES)[number]

/** Data satu transaksi sebelum disimpan. Uang dalam rupiah bulat, waktu dalam epoch ms. */
export type TransactionInput = {
  type: TransactionType
  amount: number
  fee?: number
  occurredAt: number
  categoryId?: number
  store?: string
  note?: string
  source: Source
  photoFile?: string
}
