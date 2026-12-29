/** Membuat PIN baru lewat biometrik tanpa kehilangan data (PRD F-03.6). */
import { useEffect, useState } from 'react'

import { BIOMETRIC_TEXT, PIN_TEXT } from '@/constants/texts'
import { usePinHold } from '@/features/kunci/use-pin-hold'
import { toErrorCode } from '@/lib/errors'
import { canUnlockWithBiometric, MAX_PIN_ATTEMPTS, unlockWithBiometric } from '@/services/auth'

const RESET_PROMPT = { title: BIOMETRIC_TEXT.unlock, cancelLabel: BIOMETRIC_TEXT.cancel }

/**
 * Memeriksa apakah biometrik bisa dipakai, dan menjalankan verifikasinya. Dialog tidak
 * muncul sendiri.
 *
 * @param onVerified dipanggil bila biometrik lolos.
 * @returns `isOffered` (kosong selama belum diketahui), `message` tahanan atau gagal, dan
 *   `verify`. Efek samping: membaca SecureStore dan menampilkan dialog biometrik.
 */
export function usePinReset(onVerified: () => void) {
  const [isOffered, setIsOffered] = useState<boolean>()
  const [errorMessage, setErrorMessage] = useState<string>()
  const { secondsLeft, startHold } = usePinHold()

  useEffect(() => {
    canUnlockWithBiometric().then(setIsOffered)
  }, [])

  /** Menjalankan satu verifikasi; dialog yang ditutup tidak mengubah apa pun. */
  const verify = async () => {
    setErrorMessage(undefined)
    try {
      const result = await unlockWithBiometric(RESET_PROMPT)
      if (result.status === 'success') return onVerified()
      if (result.status === 'held') return startHold(result.lockedUntil)
      if (result.status === 'failed') setErrorMessage(BIOMETRIC_TEXT.notRecognized)
    } catch (error) {
      console.warn(toErrorCode(error))
      setErrorMessage(PIN_TEXT.failed)
    }
  }

  const heldMessage = secondsLeft > 0 ? PIN_TEXT.held(MAX_PIN_ATTEMPTS, secondsLeft) : undefined

  return { isOffered, message: heldMessage ?? errorMessage, verify }
}
