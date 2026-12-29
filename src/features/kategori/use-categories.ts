/** Hook membaca kategori satu jenis, untuk form transaksi dan layar kelola. */
import { useEffect, useState } from 'react'

import { getDatabase } from '@/db/client'
import { useCategoryVersion } from '@/features/kategori/use-category-version'
import type { CategoryType } from '@/lib/category-types'
import { toErrorCode } from '@/lib/errors'
import { listCategories, type Category } from '@/services/categories'

/** Hasil baca terakhir, ditandai jenisnya. */
type LoadResult = { type: CategoryType; categories: Category[]; isFailed: boolean }

/**
 * Membaca kategori satu jenis, dan membaca ulang saat jenis atau isi tabelnya berubah.
 *
 * @param type jenis kategori.
 * @returns `categories` (kosong selama belum terbaca), `isLoaded`, `isFailed`, dan `retry`.
 *   Efek samping: membaca database, dan mencatat kode error bila gagal.
 */
export function useCategories(type: CategoryType) {
  const [result, setResult] = useState<LoadResult | null>(null)
  const [attempt, setAttempt] = useState(0)
  const version = useCategoryVersion()

  useEffect(() => {
    let isStale = false
    /** Menyimpan hasil, kecuali sudah ada pembacaan yang lebih baru. */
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
  }, [type, attempt, version])

  /** Membaca ulang setelah gagal. */
  const retry = () => setAttempt((previous) => previous + 1)
  // Kategori jenis lama tidak boleh sempat tampil setelah jenis diganti.
  const current = result?.type === type ? result : null

  return {
    categories: current?.categories ?? [],
    isLoaded: current !== null,
    isFailed: current?.isFailed ?? false,
    retry,
  }
}
