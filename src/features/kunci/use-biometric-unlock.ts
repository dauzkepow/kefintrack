/** Tawaran biometrik di layar kunci: tombol sidik jari dan dialog otomatis. */
import { useEffect, useRef, useState } from 'react'

import { BIOMETRIC_TEXT } from '@/constants/texts'
import {
  canUnlockWithBiometric,
  unlockWithBiometric,
  type BiometricUnlockResult,
} from '@/services/auth'

const UNLOCK_PROMPT = { title: BIOMETRIC_TEXT.unlock, cancelLabel: BIOMETRIC_TEXT.usePin }

/**
 * Menampilkan dialog biometrik sekali saat layar kunci dipasang. Sesudah ditutup atau gagal,
 * dialog hanya muncul lagi lewat tombol, supaya tidak berulang terus.
 *
 * @param onResult penerima hasil dialog.
 * @param onError penerima error baca atau tulis data kunci.
 * @returns aksi tombol sidik jari, atau `undefined` bila biometrik tidak bisa dipakai.
 *   Efek samping: membaca SecureStore dan menampilkan dialog.
 */
export function useBiometricUnlock(
  onResult: (result: BiometricUnlockResult) => void,
  onError: (error: unknown) => void,
): (() => void) | undefined {
  const [isOffered, setIsOffered] = useState(false)
  const hasChecked = useRef(false)

  /** Menjalankan satu percobaan biometrik. */
  const unlock = () => {
    unlockWithBiometric(UNLOCK_PROMPT).then(onResult).catch(onError)
  }

  // Tanpa daftar dependensi karena `unlock` baru setiap render; ref menjamin hanya sekali.
  useEffect(() => {
    if (hasChecked.current) return
    hasChecked.current = true
    canUnlockWithBiometric().then((isUsable) => {
      if (!isUsable) return
      setIsOffered(true)
      unlock()
    })
  })

  return isOffered ? unlock : undefined
}
