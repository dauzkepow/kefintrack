/** Hook state form tambah dan ubah transaksi: isian, validasi, dan penyimpanan. */
import { useRef, useState } from 'react'
import { Vibration } from 'react-native'

import { useToast } from '@/components/toast'
import { HAPTIC_DURATION } from '@/constants/layout'
import { FORM_TEXT } from '@/constants/texts'
import { getDatabase } from '@/db/client'
import type { ScanResult } from '@/features/scan/scan-summary'
import {
  createInitialValues,
  createValuesFrom,
  createValuesFromReceipt,
  hasChanges,
  toTransactionInput,
  type FormValues,
} from '@/features/transaksi/form-values'
import { useDuplicateGuard } from '@/features/transaksi/use-duplicate-guard'
import { toErrorCode, type ErrorCode } from '@/lib/errors'
import type { TransactionInput } from '@/lib/transaction-types'
import { validateTransaction } from '@/lib/validate-transaction'
import {
  createTransaction,
  createTransactionWithPhoto,
  updateTransaction,
  type TransactionWithCategory,
} from '@/services/transactions'

/** Asal isian form: transaksi yang diubah, atau hasil scan beserta foto sementaranya. */
type FormOrigin = {
  transaction?: TransactionWithCategory
  scan?: Pick<ScanResult, 'receipt' | 'photoUri'>
}

/** Menulis isian ke database: mengubah, menambah dengan foto nota, atau menambah biasa. */
async function storeTransaction(input: TransactionInput, { transaction, scan }: FormOrigin) {
  const db = getDatabase()
  if (transaction) await updateTransaction(db, transaction.id, input)
  else if (scan) await createTransactionWithPhoto(db, input, scan.photoUri)
  else await createTransaction(db, input)
}

/**
 * Mengelola form tambah atau ubah transaksi.
 *
 * @param origin `transaction` yang diubah (kosong berarti menambah); `scan` hasil scan nota yang
 *   mengisi form tambah.
 * @returns `values` isian; `update` mengubah sebagian isian dan menghapus pesan error;
 *   `errorCode` kesalahan terakhir; `isDirty` ada isian yang belum disimpan, termasuk hasil
 *   scan yang terbaca; `isEdited` isian sudah diubah sendiri; `isSaving`
 *   sedang menyimpan; `isSaved` sudah tersimpan; `save` menyimpan sekali dan mengembalikan
 *   kode isian yang ditolak (selain itu `undefined`); `duplicate` isian hasil scan yang ditahan
 *   karena jumlah dan tanggalnya sudah tercatat, `confirmDuplicate` tetap menyimpannya, dan
 *   `cancelDuplicate` kembali ke form. Efek samping `save`: menulis database dan file foto,
 *   menggetarkan HP, dan menampilkan toast.
 */
export function useTransactionForm({ transaction, scan }: FormOrigin = {}) {
  const receipt = scan?.receipt
  const [initialValues] = useState(() => {
    if (transaction) return createValuesFrom(transaction)
    return receipt ? createValuesFromReceipt(receipt) : createInitialValues(Date.now())
  })
  const [values, setValues] = useState(initialValues)
  const [errorCode, setErrorCode] = useState<ErrorCode | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isSaved, setIsSaved] = useState(false)
  const { duplicate, holdIfDuplicate, releaseDuplicate } = useDuplicateGuard()
  // Ref, bukan state: ketukan kedua bisa datang sebelum layar dirender ulang.
  const isSaveLocked = useRef(false)
  const showToast = useToast()

  /** Mengubah sebagian isian; pesan error lama tidak berlaku lagi. */
  const update = (changes: Partial<FormValues>) => {
    setValues((previous) => ({ ...previous, ...changes }))
    setErrorCode(null)
  }

  /** Membuka lagi tombol "Simpan" setelah penyimpanan tidak jadi. */
  const unlockSave = () => {
    setIsSaving(false)
    isSaveLocked.current = false
  }

  /** Memvalidasi lalu menyimpan. Kunci dilepas hanya bila tidak jadi tersimpan. */
  const save = async ({ isDuplicateAccepted = false } = {}) => {
    if (isSaveLocked.current) return
    const input = toTransactionInput(values, receipt ? 'scan' : transaction?.source)
    const invalidCode = validateTransaction(input, Date.now())
    if (invalidCode) {
      setErrorCode(invalidCode)
      return invalidCode
    }
    isSaveLocked.current = true
    setIsSaving(true)
    try {
      // Peringatan ganda hanya untuk hasil scan (F-04.7); catat manual tidak ditahan.
      if (scan && !isDuplicateAccepted && (await holdIfDuplicate(input))) {
        unlockSave()
        return
      }
      await storeTransaction(input, { transaction, scan })
      Vibration.vibrate(HAPTIC_DURATION)
      showToast(transaction ? FORM_TEXT.updated : FORM_TEXT.saved)
      setIsSaved(true)
    } catch (error) {
      const failureCode = toErrorCode(error)
      console.warn(failureCode)
      setErrorCode(failureCode)
      unlockSave()
    }
  }

  const isEdited = hasChanges(values, initialValues)
  // Hasil scan belum tersimpan, jadi keluar tanpa mengubah apa pun tetap ditanyakan dulu.
  const hasScanResult = Boolean(receipt && (receipt.amount || receipt.store || receipt.note))
  const isDirty = isEdited || hasScanResult

  /** Menyimpan walau tampak ganda. */
  const confirmDuplicate = () => {
    releaseDuplicate()
    return save({ isDuplicateAccepted: true })
  }

  return {
    values,
    update,
    errorCode,
    isDirty,
    isEdited,
    isSaving,
    isSaved,
    save,
    duplicate,
    confirmDuplicate,
    cancelDuplicate: releaseDuplicate,
  }
}
