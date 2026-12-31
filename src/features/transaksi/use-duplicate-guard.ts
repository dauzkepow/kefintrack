/** Hook penahan simpan bila transaksinya tampak sudah tercatat (PRD F-04.7). */
import { useState } from 'react'

import { getDatabase } from '@/db/client'
import type { TransactionInput } from '@/lib/transaction-types'
import { findSameAmountOnDate } from '@/services/transactions'

/**
 * Mengelola transaksi yang ditahan karena tampak ganda.
 *
 * @returns `duplicate` input yang ditahan, atau `null`; `holdIfDuplicate` menahan input bila
 *   jumlah dan tanggalnya sudah ada lalu mengembalikan `true`; `releaseDuplicate` melepasnya.
 *   Efek samping `holdIfDuplicate`: membaca database, dan melempar
 *   `AppError('DB_READ_FAILED')` bila gagal.
 */
export function useDuplicateGuard() {
  const [duplicate, setDuplicate] = useState<TransactionInput | null>(null)

  /** Memeriksa database dan menahan input yang tampak ganda. */
  const holdIfDuplicate = async (input: TransactionInput) => {
    if (!(await findSameAmountOnDate(getDatabase(), input))) return false
    setDuplicate(input)
    return true
  }

  const releaseDuplicate = () => setDuplicate(null)

  return { duplicate, holdIfDuplicate, releaseDuplicate }
}
