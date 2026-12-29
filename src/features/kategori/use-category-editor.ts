/** Hook modal tambah dan ganti nama kategori. */
import { useRef, useState } from 'react'

import { useToast } from '@/components/toast'
import { CATEGORY_TEXT } from '@/constants/texts'
import { getDatabase } from '@/db/client'
import type { CategoryType } from '@/lib/category-types'
import { toErrorCode, type ErrorCode } from '@/lib/errors'
import { createCategory, renameCategory, type Category } from '@/services/categories'

/** Isi modal yang sedang terbuka; `category` kosong berarti menambah. */
type Draft = { category?: Category; name: string }

/**
 * Mengelola satu modal nama kategori.
 *
 * @param type jenis untuk kategori baru.
 * @returns `draft` (`null` bila tertutup), `errorCode`, `openNew`, `openRename`,
 *   `changeName`, `close`, dan `save` yang menyimpan sekali. Efek samping `save`: menulis
 *   database dan menampilkan toast.
 */
export function useCategoryEditor(type: CategoryType) {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [errorCode, setErrorCode] = useState<ErrorCode | null>(null)
  // Ref, bukan state: ketukan kedua bisa datang sebelum layar dirender ulang.
  const isSaveLocked = useRef(false)
  const showToast = useToast()

  /** Membuka modal dengan isian tertentu, tanpa pesan error lama. */
  const open = (next: Draft) => {
    setErrorCode(null)
    setDraft(next)
  }

  /** Mengganti isian; pesan error lama tidak berlaku lagi. */
  const changeName = (name: string) => {
    setErrorCode(null)
    setDraft((previous) => previous && { ...previous, name })
  }

  /** Menyimpan lalu menutup modal; saat gagal modal dan isinya tetap. */
  const save = async () => {
    if (!draft || isSaveLocked.current) return
    isSaveLocked.current = true
    try {
      if (draft.category) await renameCategory(getDatabase(), draft.category.id, draft.name)
      else await createCategory(getDatabase(), type, draft.name)
      showToast(CATEGORY_TEXT.saved)
      setDraft(null)
    } catch (error) {
      const failureCode = toErrorCode(error)
      console.warn(failureCode)
      setErrorCode(failureCode)
    } finally {
      isSaveLocked.current = false
    }
  }

  return {
    draft,
    errorCode,
    openNew: () => open({ name: '' }),
    openRename: (category: Category) => open({ category, name: category.name }),
    changeName,
    close: () => setDraft(null),
    save,
  }
}
