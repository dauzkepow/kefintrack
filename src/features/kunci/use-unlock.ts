/** Alur memeriksa PIN di layar kunci. */
import { useEffect, useState } from 'react'
import { Vibration } from 'react-native'

import { HAPTIC_DURATION } from '@/constants/layout'
import { PIN_TEXT } from '@/constants/texts'
import { getDatabase } from '@/db/client'
import { usePinHold } from '@/features/kunci/use-pin-hold'
import { toErrorCode } from '@/lib/errors'
import { getPinLockedUntil, getStartupState, MAX_PIN_ATTEMPTS, verifyPin } from '@/services/auth'

/**
 * Menyusun pesan layar kunci; tahanan mengalahkan pesan lain.
 *
 * @param secondsLeft sisa tahanan.
 * @param isChecking PIN sedang diperiksa.
 * @param errorMessage hasil percobaan terakhir.
 * @returns pesan, atau `undefined`. Tanpa efek samping.
 */
function describeState(secondsLeft: number, isChecking: boolean, errorMessage?: string) {
  if (secondsLeft > 0) return PIN_TEXT.held(MAX_PIN_ATTEMPTS, secondsLeft)
  return isChecking ? PIN_TEXT.checking : errorMessage
}

/**
 * Memeriksa PIN dan menampilkan tahanan, termasuk tahanan sisa sebelum aplikasi ditutup.
 *
 * @param onUnlock dipanggil bila PIN benar.
 * @param onPinLost dipanggil bila data PIN ternyata hilang atau rusak.
 * @returns `message`, `isError`, `isDisabled` untuk layar, dan `submit` penerima PIN.
 *   Efek samping: memperbarui hitungan salah dan menggetarkan HP bila salah.
 */
export function useUnlock(onUnlock: () => void, onPinLost: () => void) {
  const [isChecking, setIsChecking] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string>()
  const { secondsLeft, startHold } = usePinHold()

  useEffect(() => {
    getPinLockedUntil()
      .then((lockedUntil) => lockedUntil !== null && startHold(lockedUntil))
      // Input tetap dibuka: `verifyPin` menegakkan tahanan sendiri.
      .catch((error: unknown) => console.warn(toErrorCode(error)))
      .finally(() => setIsChecking(false))
  }, [startHold])

  /** Membedakan PIN yang hilang (ada jalan keluar) dari gagal baca sesaat. */
  const handleFailure = async (error: unknown) => {
    console.warn(toErrorCode(error))
    const state = await getStartupState(getDatabase()).catch(() => null)
    if (state === 'lost') return onPinLost()
    setErrorMessage(PIN_TEXT.failed)
  }

  /** Memeriksa satu PIN lengkap. */
  const submit = async (pin: string) => {
    setIsChecking(true)
    try {
      const result = await verifyPin(pin)
      if (result.ok) return onUnlock()
      Vibration.vibrate(HAPTIC_DURATION)
      // Saat ditahan, pesan hitung mundur yang tampil; sesudahnya tidak ada sisa pesan.
      const isHeld = result.lockedUntil !== undefined
      setErrorMessage(isHeld ? undefined : PIN_TEXT.wrong)
      if (result.lockedUntil !== undefined) startHold(result.lockedUntil)
    } catch (error) {
      await handleFailure(error)
    } finally {
      setIsChecking(false)
    }
  }

  return {
    message: describeState(secondsLeft, isChecking, errorMessage),
    isError: secondsLeft > 0 || !isChecking,
    isDisabled: isChecking || secondsLeft > 0,
    submit,
  }
}
