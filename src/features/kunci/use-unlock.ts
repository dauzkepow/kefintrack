/** Alur membuka kunci dengan PIN atau biometrik. */
import { BIOMETRIC_TEXT } from '@/constants/texts'
import { getDatabase } from '@/db/client'
import { useBiometricUnlock } from '@/features/kunci/use-biometric-unlock'
import { usePinCheck } from '@/features/kunci/use-pin-check'
import { getStartupState, type BiometricUnlockResult } from '@/services/auth'

/**
 * Memeriksa PIN atau biometrik untuk layar kunci.
 *
 * @param onUnlock dipanggil bila PIN benar.
 * @param onPinLost dipanggil bila data PIN ternyata hilang atau rusak.
 * @returns `message`, `isError`, `isDisabled` untuk layar, `submit` penerima PIN, dan
 *   `onBiometric` (kosong bila biometrik tidak bisa dipakai).
 *   Efek samping: menampilkan dialog biometrik sekali, memperbarui hitungan salah, dan
 *   menggetarkan HP bila PIN salah.
 */
export function useUnlock(onUnlock: () => void, onPinLost: () => void) {
  /** Membedakan PIN yang hilang (ada jalan keluar) dari gagal baca sesaat. */
  const recoverLostPin = async () => {
    const state = await getStartupState(getDatabase()).catch(() => null)
    if (state === 'lost') onPinLost()
    return state === 'lost'
  }
  const { status, submit, startHold, showError, handleFailure } = usePinCheck(
    onUnlock,
    recoverLostPin,
  )

  /** Menindaklanjuti dialog biometrik; dialog yang ditutup tidak mengubah apa pun. */
  const handleBiometric = (result: BiometricUnlockResult) => {
    if (result.status === 'success') return onUnlock()
    if (result.status === 'held') return startHold(result.lockedUntil)
    if (result.status === 'failed') showError(BIOMETRIC_TEXT.notRecognized)
  }
  const onBiometric = useBiometricUnlock(handleBiometric, handleFailure)

  return { ...status, submit, onBiometric }
}
