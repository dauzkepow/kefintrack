/** Hook penanda perubahan tabel kategori. */
import { useLiveQuery } from 'drizzle-orm/expo-sqlite'

import { getDatabase } from '@/db/client'
import { selectCategoryChanges } from '@/services/categories'

/**
 * Memantau tabel kategori. Diperlukan karena `useLiveQuery` hanya memantau tabel utama
 * sebuah query, sehingga ganti nama kategori tidak terlihat oleh query transaksi.
 *
 * @returns nilai yang berganti setiap tabel kategori berubah; dipakai sebagai dependensi
 *   pembacaan ulang. Efek samping: membaca database dan mendengarkan perubahannya.
 */
export function useCategoryVersion(): Date | undefined {
  return useLiveQuery(selectCategoryChanges(getDatabase())).updatedAt
}
