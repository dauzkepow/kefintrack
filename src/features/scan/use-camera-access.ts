/** Izin kamera: diminta saat layar kamera dibuka, dan dibaca ulang saat aplikasi kembali. */
import { useCameraPermissions } from 'expo-camera'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

import { toErrorCode } from '@/lib/errors'

/**
 * `checking` berarti izin sedang dibaca atau dialognya sedang terbuka; `failed` berarti izin
 * tidak bisa dibaca atau diminta (bukan ditolak).
 */
export type CameraAccess = 'checking' | 'granted' | 'denied' | 'failed'

/**
 * Meminta izin kamera satu kali per pembukaan layar, dan sekali lagi setiap `retry`.
 *
 * @param isCovered layar sedang tertutup kunci; dialog izin tidak dimunculkan di atas kunci.
 * @returns `access` keadaan izin; `retry` membaca ulang setelah gagal. Efek samping: bisa
 *   memunculkan dialog izin Android, dan memasang pendengar `AppState` agar izin yang
 *   diberikan lewat pengaturan HP langsung terpakai.
 */
export function useCameraAccess(isCovered: boolean) {
  // Dibaca sendiri: pembacaan otomatis bawaan hook tidak bisa ditangkap bila gagal.
  const [permission, requestPermission, getPermission] = useCameraPermissions({ get: false })
  const [hasAnswered, setHasAnswered] = useState(false)
  const [hasFailed, setHasFailed] = useState(false)
  // Ref: dialog izin menjeda aplikasi, sehingga efek bisa jalan lagi sebelum ada jawaban.
  const hasRequested = useRef(false)
  const isRequestNeeded = permission !== null && !permission.granted && permission.canAskAgain

  /** Mencatat kegagalan agar layar menawarkan coba lagi. */
  const markFailed = useCallback((error: unknown) => {
    console.warn(toErrorCode(error))
    setHasFailed(true)
  }, [])

  useEffect(() => {
    if (!isRequestNeeded || isCovered || hasFailed || hasRequested.current) return
    hasRequested.current = true
    requestPermission()
      .then(() => setHasAnswered(true))
      .catch((error: unknown) => {
        hasRequested.current = false
        markFailed(error)
      })
  }, [isRequestNeeded, isCovered, hasFailed, requestPermission, markFailed])

  /** Membaca izin yang berlaku sekarang. */
  const read = useCallback(() => {
    getPermission().catch(markFailed)
  }, [getPermission, markFailed])

  useEffect(() => {
    read()
    const subscription = AppState.addEventListener('change', (appState) => {
      if (appState === 'active') read()
    })
    return () => subscription.remove()
  }, [read])

  /** Membaca ulang setelah gagal; permintaan izin ikut diulang bila masih diperlukan. */
  const retry = () => {
    setHasFailed(false)
    read()
  }

  /** Menentukan keadaan; izin yang sudah diberikan mengalahkan kegagalan sebelumnya. */
  const resolveAccess = (): CameraAccess => {
    if (permission?.granted) return 'granted'
    if (hasFailed) return 'failed'
    if (permission && (!permission.canAskAgain || hasAnswered)) return 'denied'
    return 'checking'
  }

  return { access: resolveAccess(), retry }
}
