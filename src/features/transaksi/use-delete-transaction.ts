/** Hook hapus transaksi: konfirmasi, hapus sekali, dan tutup layar. */
import { useRef, useState } from 'react'

import { useToast } from '@/components/toast'
import { DETAIL_TEXT } from '@/constants/texts'
import { getDatabase } from '@/db/client'
import { leaveScreen } from '@/features/transaksi/use-form-navigation'
import { toErrorCode } from '@/lib/errors'
import { deleteTransaction } from '@/services/transactions'

/**
 * Mengelola penghapusan satu transaksi.
 *
 * @param id transaksi.
 * @returns `isConfirming` dialog perlu tampil; `isDeleting` sedang atau sudah dihapus;
 *   `hasFailed` gagal; `ask` membuka dialog; `cancel` menutupnya; `remove` menghapus sekali.
 *   Efek samping `remove`: menulis database, menampilkan toast, dan menutup layar.
 */
export function useDeleteTransaction(id: number) {
  const [isConfirming, setIsConfirming] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [hasFailed, setHasFailed] = useState(false)
  // Ref, bukan state: ketukan kedua bisa datang sebelum layar dirender ulang.
  const isLocked = useRef(false)
  const showToast = useToast()

  /** Membuka dialog; pesan gagal sebelumnya tidak berlaku lagi. */
  const ask = () => {
    setHasFailed(false)
    setIsConfirming(true)
  }

  /** Menghapus transaksi. Kunci dilepas hanya bila gagal. */
  const remove = async () => {
    if (isLocked.current) return
    isLocked.current = true
    setIsConfirming(false)
    setIsDeleting(true)
    try {
      await deleteTransaction(getDatabase(), id)
      showToast(DETAIL_TEXT.deleted)
      leaveScreen()
    } catch (error) {
      console.warn(toErrorCode(error))
      setHasFailed(true)
      setIsDeleting(false)
      isLocked.current = false
    }
  }

  const cancel = () => setIsConfirming(false)

  return { isConfirming, isDeleting, hasFailed, ask, cancel, remove }
}
