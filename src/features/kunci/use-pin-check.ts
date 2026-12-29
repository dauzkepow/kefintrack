/** Alur memeriksa PIN, dipakai layar kunci dan ganti PIN. */
import { useEffect, useState } from 'react'
import { Vibration } from 'react-native'

import { HAPTIC_DURATION } from '@/constants/layout'
import { PIN_TEXT } from '@/constants/texts'
import { usePinHold } from '@/features/kunci/use-pin-hold'
import { toErrorCode } from '@/lib/errors'
import { getPinLockedUntil, MAX_PIN_ATTEMPTS, verifyPin } from '@/services/auth'

/** Penangan gagal baca atau tulis; `true` berarti sudah ditangani tanpa perlu pesan. */
type Recover = () => Promise<boolean>

/**
 * Menyusun pesan layar PIN; tahanan mengalahkan pesan lain.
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
 * @param onCorrect dipanggil bila PIN benar.
 * @param recover dicoba lebih dulu saat pemeriksaan gagal.
 * @returns `status` untuk layar (`message`, `isError`, `isDisabled`), `submit` penerima
 *   PIN, serta `startHold`, `showError`, dan `handleFailure` untuk biometrik.
 *   Efek samping: memperbarui hitungan salah dan menggetarkan HP bila PIN salah.
 */
export function usePinCheck(onCorrect: () => void, recover?: Recover) {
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

  /** Mencatat kode error, lalu menampilkan pesan bila tidak ada jalan keluar lain. */
  const handleFailure = async (error: unknown) => {
    console.warn(toErrorCode(error))
    if (await recover?.()) return
    setErrorMessage(PIN_TEXT.failed)
  }

  /** Memeriksa satu PIN lengkap. */
  const submit = async (pin: string) => {
    setIsChecking(true)
    try {
      const result = await verifyPin(pin)
      if (result.ok) return onCorrect()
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

  const status = {
    message: describeState(secondsLeft, isChecking, errorMessage),
    isError: secondsLeft > 0 || !isChecking,
    isDisabled: isChecking || secondsLeft > 0,
  }

  return { status, submit, startHold, showError: setErrorMessage, handleFailure }
}
