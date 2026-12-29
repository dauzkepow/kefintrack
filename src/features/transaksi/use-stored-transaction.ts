/** Hook membaca satu transaksi sekali, sebagai isi awal form ubah. */
import { useEffect, useState } from 'react'

import { getDatabase } from '@/db/client'
import { toErrorCode } from '@/lib/errors'
import { getTransaction, type TransactionWithCategory } from '@/services/transactions'

/**
 * Membaca transaksi sekali saja; tidak dipantau agar ketikan di form tidak tertimpa.
 *
 * @param id transaksi.
 * @returns `undefined` selama memuat, `null` bila tidak ada atau gagal dibaca. Efek samping:
 *   membaca database, dan mencatat kode error bila gagal.
 */
export function useStoredTransaction(id: number) {
  const [stored, setStored] = useState<TransactionWithCategory | null>()

  useEffect(() => {
    /** Menyimpan hasil baca; kegagalan diperlakukan sama dengan tidak ada. */
    const load = async () => {
      try {
        setStored(await getTransaction(getDatabase(), id))
      } catch (error) {
        console.warn(toErrorCode(error))
        setStored(null)
      }
    }
    load()
  }, [id])

  return stored
}
