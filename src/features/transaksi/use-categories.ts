/** Hook membaca kategori untuk pilihan di form transaksi. */
import { useEffect, useState } from 'react'

import { getDatabase } from '@/db/client'
import type { CategoryType } from '@/lib/category-types'
import { toErrorCode } from '@/lib/errors'
import { listCategories, type Category } from '@/services/categories'

/** Hasil baca terakhir, ditandai jenisnya. */
type LoadResult = { type: CategoryType; categories: Category[]; isFailed: boolean }

/**
 * Membaca kategori satu jenis, dan membaca ulang saat jenis berganti.
 *
 * @param type jenis kategori.
 * @returns `categories` (kosong selama belum terbaca), `isFailed`, dan `retry`. Efek
 *   samping: membaca database, dan mencatat kode error bila gagal.
 */
export function useCategories(type: CategoryType) {
  const [result, setResult] = useState<LoadResult | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let isStale = false
    /** Menyimpan hasil, kecuali jenisnya sudah diganti selama membaca. */
    const load = async () => {
      try {
        const categories = await listCategories(getDatabase(), type)
        if (!isStale) setResult({ type, categories, isFailed: false })
      } catch (error) {
        console.warn(toErrorCode(error))
        if (!isStale) setResult({ type, categories: [], isFailed: true })
      }
    }
    load()
    return () => {
      isStale = true
    }
  }, [type, attempt])

  /** Membaca ulang setelah gagal. */
  const retry = () => setAttempt((previous) => previous + 1)
  // Kategori jenis lama tidak boleh sempat tampil setelah jenis diganti.
  const current = result?.type === type ? result : null

  return { categories: current?.categories ?? [], isFailed: current?.isFailed ?? false, retry }
}
