/** Hook saklar "Sidik jari atau wajah" di Pengaturan. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

import { BIOMETRIC_TEXT, FORM_TEXT } from '@/constants/texts'
import { toErrorCode } from '@/lib/errors'
import {
  isBiometricAvailable,
  isBiometricEnabled,
  setBiometricEnabled,
  type BiometricAvailability,
} from '@/services/auth'

/** Pilihan tersimpan dan kemampuan HP. */
type BiometricSetting = { isEnabled: boolean; availability: BiometricAvailability }

/**
 * Membaca saklar dan kemampuan HP, juga setiap aplikasi kembali ke depan, karena sidik jari
 * bisa didaftarkan atau dihapus di pengaturan HP sementara layar ini tetap terpasang.
 *
 * @returns `setting` (kosong selama belum terbaca), `isFailed`, `setSetting`, dan `reload`.
 *   Efek samping: membaca SecureStore dan memasang pendengar `AppState`.
 */
function useStoredBiometric() {
  const [setting, setSetting] = useState<BiometricSetting>()
  const [isFailed, setIsFailed] = useState(false)

  const reload = useCallback(() => {
    Promise.all([isBiometricEnabled(), isBiometricAvailable()])
      .then(([isEnabled, availability]) => {
        setSetting({ isEnabled, availability })
        setIsFailed(false)
      })
      .catch((error: unknown) => {
        console.warn(toErrorCode(error))
        setIsFailed(true)
      })
  }, [])

  useEffect(() => {
    reload()
    const subscription = AppState.addEventListener('change', (appState) => {
      if (appState === 'active') reload()
    })
    return () => subscription.remove()
  }, [reload])

  return { setting, isFailed, setSetting, reload }
}

/**
 * Mengelola saklar biometrik.
 *
 * @returns `isOn`, `isDisabled`, `unavailableReason`, `errorMessage`, `isFailed` (gagal
 *   baca), `reload`, dan `toggle`. Efek samping `toggle`: menampilkan dialog biometrik saat
 *   mengaktifkan dan menulis SecureStore.
 */
export function useBiometricSetting() {
  const { setting, isFailed, setSetting, reload } = useStoredBiometric()
  const [errorMessage, setErrorMessage] = useState<string>()
  // Ref, bukan state: ketukan kedua bisa datang sebelum layar dirender ulang.
  const isSaveLocked = useRef(false)
  const availability = setting?.availability
  const isAvailable = availability?.available === true

  /** Menyimpan keadaan baru; bila verifikasi batal atau gagal, saklar tidak berubah. */
  const toggle = async (on: boolean) => {
    if (isSaveLocked.current || !setting) return
    isSaveLocked.current = true
    setErrorMessage(undefined)
    try {
      const result = await setBiometricEnabled(on)
      if (result === 'success') setSetting({ ...setting, isEnabled: on })
      if (result === 'failed') setErrorMessage(BIOMETRIC_TEXT.verifyFailed)
    } catch (error) {
      console.warn(toErrorCode(error))
      setErrorMessage(FORM_TEXT.saveFailed)
    } finally {
      isSaveLocked.current = false
    }
  }

  return {
    isOn: isAvailable && setting?.isEnabled === true,
    isDisabled: !isAvailable,
    unavailableReason: availability?.available === false ? availability.reason : undefined,
    errorMessage,
    isFailed,
    reload,
    toggle,
  }
}
