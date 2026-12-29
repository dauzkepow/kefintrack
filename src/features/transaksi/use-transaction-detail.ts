/** Hook satu transaksi yang ikut berubah setelah diubah atau dihapus. */
import { useLiveQuery } from 'drizzle-orm/expo-sqlite'
import { useEffect } from 'react'

import { getDatabase } from '@/db/client'
import { useCategoryVersion } from '@/features/kategori/use-category-version'
import type { ErrorCode } from '@/lib/errors'
import { selectTransaction } from '@/services/transactions'

// Diketik agar salah tulis kode ketahuan saat build.
const READ_ERROR_CODE: ErrorCode = 'DB_READ_FAILED'

/**
 * Memantau satu transaksi, termasuk perubahan nama kategorinya.
 *
 * @param id transaksi.
 * @returns `transaction` (`undefined` bila tidak ada atau belum terbaca), `isLoaded`, dan
 *   `isFailed`. Efek samping: membaca database dan mencatat kode error.
 */
export function useTransactionDetail(id: number) {
  const categoryVersion = useCategoryVersion()
  const { data, error, updatedAt } = useLiveQuery(selectTransaction(getDatabase(), id), [
    id,
    categoryVersion,
  ])

  useEffect(() => {
    // Hanya kode yang dicatat, karena pesan asli SQLite bisa memuat isi data.
    if (error) console.warn(READ_ERROR_CODE)
  }, [error])

  return {
    transaction: data.at(0),
    isLoaded: updatedAt !== undefined,
    isFailed: error !== undefined,
  }
}
