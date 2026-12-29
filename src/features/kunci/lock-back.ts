/**
 * Tombol Kembali HP di layar kunci. Ada dua jalur: layar kunci biasa menerima `BackHandler`,
 * sedangkan di dalam `Modal` Android mengirimnya ke `onRequestClose` milik Modal itu.
 */
import { createContext, useCallback, useContext, useEffect, useRef } from 'react'
import { BackHandler } from 'react-native'

/** Mendaftarkan penangan Kembali; mengembalikan fungsi untuk melepasnya. */
type RegisterBack = (onBack: () => void) => () => void

/** Penghubung dari layar di dalam Modal kunci ke `onRequestClose`. */
export const LockBackContext = createContext<RegisterBack>(() => () => {})

/**
 * Dipakai pemilik Modal kunci.
 *
 * @returns `register` untuk `LockBackContext`, dan `goBack` yang menjalankan penangan
 *   terdaftar; `false` bila tidak ada. Tanpa efek samping lain.
 */
export function useLockBackTarget() {
  const handler = useRef<(() => void) | null>(null)

  const register = useCallback<RegisterBack>((onBack) => {
    handler.current = onBack
    return () => {
      handler.current = null
    }
  }, [])

  /** Menjalankan penangan terdaftar; penangan bisa melepas dirinya saat berjalan. */
  const goBack = () => {
    const onBack = handler.current
    onBack?.()
    return onBack !== null
  }

  return { register, goBack }
}

/**
 * Menjadikan tombol Kembali HP menjalankan `onBack` selama layar terpasang.
 *
 * @param onBack aksi Kembali.
 * @returns tidak ada; efek samping: memasang pendengar `BackHandler` dan mendaftar ke Modal.
 */
export function useLockBack(onBack: () => void): void {
  const register = useContext(LockBackContext)

  useEffect(() => {
    const unregister = register(onBack)
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack()
      return true
    })
    return () => {
      unregister()
      subscription.remove()
    }
  }, [register, onBack])
}
