/** Hook state form tambah dan ubah transaksi: isian, validasi, dan penyimpanan. */
import { useRef, useState } from 'react'
import { Vibration } from 'react-native'

import { useToast } from '@/components/toast'
import { HAPTIC_DURATION } from '@/constants/layout'
import { FORM_TEXT } from '@/constants/texts'
import { getDatabase } from '@/db/client'
import {
  createInitialValues,
  createValuesFrom,
  hasChanges,
  toTransactionInput,
  type FormValues,
} from '@/features/transaksi/form-values'
import { toErrorCode, type ErrorCode } from '@/lib/errors'
import { validateTransaction } from '@/lib/validate-transaction'
import {
  createTransaction,
  updateTransaction,
  type TransactionWithCategory,
} from '@/services/transactions'

/**
 * Mengelola form tambah atau ubah transaksi.
 *
 * @param transaction transaksi yang diubah; kosong berarti menambah.
 * @returns `values` isian; `update` mengubah sebagian isian dan menghapus pesan error;
 *   `errorCode` kesalahan terakhir; `isDirty` ada isian yang belum disimpan; `isSaving`
 *   sedang menyimpan; `isSaved` sudah tersimpan; `save` menyimpan sekali dan mengembalikan
 *   kode isian yang ditolak (selain itu `undefined`). Efek samping
 *   `save`: menulis database, menggetarkan HP, dan menampilkan toast.
 */
export function useTransactionForm(transaction?: TransactionWithCategory) {
  const [initialValues] = useState(() =>
    transaction ? createValuesFrom(transaction) : createInitialValues(Date.now()),
  )
  const [values, setValues] = useState(initialValues)
  const [errorCode, setErrorCode] = useState<ErrorCode | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isSaved, setIsSaved] = useState(false)
  // Ref, bukan state: ketukan kedua bisa datang sebelum layar dirender ulang.
  const isSaveLocked = useRef(false)
  const showToast = useToast()

  /** Mengubah sebagian isian; pesan error lama tidak berlaku lagi. */
  const update = (changes: Partial<FormValues>) => {
    setValues((previous) => ({ ...previous, ...changes }))
    setErrorCode(null)
  }

  /** Memvalidasi lalu menyimpan. Kunci dilepas hanya bila gagal. */
  const save = async () => {
    if (isSaveLocked.current) return
    const input = toTransactionInput(values, transaction?.source)
    const invalidCode = validateTransaction(input, Date.now())
    if (invalidCode) {
      setErrorCode(invalidCode)
      return invalidCode
    }
    isSaveLocked.current = true
    setIsSaving(true)
    try {
      if (transaction) await updateTransaction(getDatabase(), transaction.id, input)
      else await createTransaction(getDatabase(), input)
      Vibration.vibrate(HAPTIC_DURATION)
      showToast(transaction ? FORM_TEXT.updated : FORM_TEXT.saved)
      setIsSaved(true)
    } catch (error) {
      const failureCode = toErrorCode(error)
      console.warn(failureCode)
      setErrorCode(failureCode)
      setIsSaving(false)
      isSaveLocked.current = false
    }
  }

  const isDirty = hasChanges(values, initialValues)

  return { values, update, errorCode, isDirty, isSaving, isSaved, save }
}
