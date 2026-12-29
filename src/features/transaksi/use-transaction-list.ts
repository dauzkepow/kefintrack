/** Hook daftar transaksi yang ikut berubah saat tabel transaksi berubah. */
import { useEffect } from 'react'

import { getDatabase } from '@/db/client'
import { useCoalescedQuery } from '@/features/database/use-coalesced-query'
import { useCategoryVersion } from '@/features/kategori/use-category-version'
import type { ErrorCode } from '@/lib/errors'
import { selectTransactionList } from '@/services/transactions'

// Diketik agar salah tulis kode ketahuan saat build.
const READ_ERROR_CODE: ErrorCode = 'DB_READ_FAILED'

/**
 * Memantau daftar transaksi, terbaru dulu, termasuk perubahan nama kategori.
 *
 * `useCoalescedQuery` tidak pernah menghapus errornya, jadi "Coba lagi" harus memasang ulang
 * komponen yang memakai hook ini.
 *
 * @returns `items` daftar transaksi, `isLoaded` sudah pernah terbaca, dan `isFailed`.
 *   Efek samping: membaca database, mendengarkan perubahannya, dan mencatat kode error.
 */
export function useTransactionList() {
  const categoryVersion = useCategoryVersion()
  // Digabung: hapus kategori atau pulihkan mengubah ribuan baris sekaligus (task 64).
  const { data, error, updatedAt } = useCoalescedQuery(
    selectTransactionList(getDatabase()),
    'transactions',
    categoryVersion,
  )

  useEffect(() => {
    // Hanya kode yang dicatat, karena pesan asli SQLite bisa memuat isi data.
    if (error) console.warn(READ_ERROR_CODE)
  }, [error])

  return { items: data, isLoaded: updatedAt !== undefined, isFailed: error !== undefined }
}
