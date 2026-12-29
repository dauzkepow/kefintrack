/** Hook hapus kategori: konfirmasi lalu hapus. */
import { useRef, useState } from 'react'

import { getDatabase } from '@/db/client'
import { toErrorCode } from '@/lib/errors'
import { deleteCategory, type Category } from '@/services/categories'

/**
 * Mengelola penghapusan kategori.
 *
 * @returns `pending` kategori yang menunggu konfirmasi (`null` bila tidak ada); `hasFailed`
 *   gagal; `ask` membuka dialog; `cancel` menutupnya; `remove` menghapus sekali. Efek
 *   samping `remove`: menulis database.
 */
export function useCategoryRemoval() {
  const [pending, setPending] = useState<Category | null>(null)
  const [hasFailed, setHasFailed] = useState(false)
  // Ref, bukan state: ketukan kedua bisa datang sebelum layar dirender ulang.
  const isLocked = useRef(false)

  /** Membuka dialog; pesan gagal sebelumnya tidak berlaku lagi. */
  const ask = (category: Category) => {
    setHasFailed(false)
    setPending(category)
  }

  /** Menghapus kategori yang dikonfirmasi. */
  const remove = async () => {
    if (!pending || isLocked.current) return
    isLocked.current = true
    setPending(null)
    try {
      await deleteCategory(getDatabase(), pending.id)
    } catch (error) {
      console.warn(toErrorCode(error))
      setHasFailed(true)
    } finally {
      isLocked.current = false
    }
  }

  return { pending, hasFailed, ask, cancel: () => setPending(null), remove }
}
