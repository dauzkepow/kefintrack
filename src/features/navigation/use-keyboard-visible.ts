/** Hook status keyboard, dipakai untuk menyembunyikan menu bawah (DESIGN bagian 3). */
import { useEffect, useState } from 'react'
import { Keyboard } from 'react-native'

/**
 * Mengikuti buka-tutup keyboard. Efek samping: memasang dan melepas pendengar keyboard.
 *
 * @returns `true` selama keyboard terbuka.
 */
export function useKeyboardVisible(): boolean {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', () => setIsVisible(true))
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => setIsVisible(false))
    return () => {
      showSubscription.remove()
      hideSubscription.remove()
    }
  }, [])

  return isVisible
}
