/** Pewaktu latar belakang: memantau aplikasi ditinggal dan kembali. */
import { useEffect, useState } from 'react'
import { AppState, Keyboard } from 'react-native'

import { isAwayTooLong, type TimeMark } from '@/lib/lock-timing'
import { isBiometricPromptOpen, subscribeBiometricPromptClose } from '@/services/auth'

/**
 * Membaca kedua jam sekarang.
 *
 * @returns penanda waktu. Tanpa efek samping.
 */
const markNow = (): TimeMark => ({ wall: Date.now(), monotonic: performance.now() })

/**
 * Melaporkan apakah aplikasi sedang di belakang, dan meminta kunci bila kembali setelah
 * ditinggal terlalu lama.
 *
 * @param onAwayTooLong dipanggil saat kembali dan harus terkunci; harus stabil antar render.
 * @returns `true` selama aplikasi tidak di depan. Efek samping: memasang pendengar
 *   `AppState` dan menutup keyboard saat ditinggal.
 */
export function useAwayLock(onAwayTooLong: () => void): boolean {
  const [isAway, setIsAway] = useState(false)

  useEffect(() => {
    let leftAt: TimeMark | null = null
    /** Menutup keyboard dan memasang penutup isi. */
    const cover = () => {
      Keyboard.dismiss()
      setIsAway(true)
    }
    // Penutup ditunda selama dialog terbuka; dipasang bila sampai dialog selesai aplikasi
    // masih di belakang.
    const unsubscribePrompt = subscribeBiometricPromptClose(() => {
      if (leftAt) cover()
    })
    const subscription = AppState.addEventListener('change', (appState) => {
      if (appState !== 'active') {
        leftAt ??= markNow()
        // Dialog biometrik bisa menjeda aplikasi, jadi tidak ditutupi. Waktunya tetap dicatat
        // agar pengguna yang benar-benar pergi saat dialog terbuka tetap terkunci.
        if (isBiometricPromptOpen()) return
        cover()
        return
      }
      if (leftAt && isAwayTooLong(leftAt, markNow())) onAwayTooLong()
      leftAt = null
      setIsAway(false)
    })
    return () => {
      subscription.remove()
      unsubscribePrompt()
    }
  }, [onAwayTooLong])

  return isAway
}
