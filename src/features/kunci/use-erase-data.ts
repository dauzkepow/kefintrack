/** Alur hapus data dengan dua konfirmasi (PRD F-03.7). */
import { useRef, useState } from 'react'

import { DOUBLE_TAP_GUARD_MS } from '@/constants/layout'
import { FORGOT_PIN_TEXT } from '@/constants/texts'
import { getDatabase } from '@/db/client'
import { toErrorCode } from '@/lib/errors'
import { eraseAllData } from '@/services/auth'

/** Konfirmasi yang sedang terbuka. */
type ConfirmStep = 'closed' | 'first' | 'final'

/**
 * Mengelola konfirmasi dan penghapusan.
 *
 * @param onErased dipanggil setelah semuanya terhapus.
 * @returns `step`, `isErasing`, `errorMessage`, serta aksi `ask`, `proceed`, `cancel`, dan
 *   `confirm`. Efek samping `confirm`: menghapus seluruh data aplikasi.
 */
export function useEraseData(onErased: () => void) {
  const [step, setStep] = useState<ConfirmStep>('closed')
  const [isErasing, setIsErasing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string>()
  const finalOpenedAt = useRef(0)
  // Ref, bukan state: ketukan kedua bisa datang sebelum layar dirender ulang.
  const isRunning = useRef(false)

  /** Membuka konfirmasi kedua. */
  const proceed = () => {
    finalOpenedAt.current = performance.now()
    setStep('final')
  }

  /** Menghapus data. Ketukan ganda dari konfirmasi pertama diabaikan. */
  const confirm = async () => {
    const isDoubleTap = performance.now() - finalOpenedAt.current < DOUBLE_TAP_GUARD_MS
    if (isDoubleTap || isRunning.current) return
    isRunning.current = true
    setStep('closed')
    setErrorMessage(undefined)
    setIsErasing(true)
    try {
      await eraseAllData(getDatabase())
      onErased()
    } catch (error) {
      console.warn(toErrorCode(error))
      const isIncomplete = toErrorCode(error) === 'ERASE_INCOMPLETE'
      setErrorMessage(isIncomplete ? FORGOT_PIN_TEXT.eraseIncomplete : FORGOT_PIN_TEXT.eraseFailed)
      setIsErasing(false)
      isRunning.current = false
    }
  }

  return {
    step,
    isErasing,
    errorMessage,
    ask: () => setStep('first'),
    proceed,
    cancel: () => setStep('closed'),
    confirm,
  }
}
