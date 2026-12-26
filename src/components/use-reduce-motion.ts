/** Hook untuk pengaturan "Kurangi animasi" di HP (DESIGN bagian 8). */
import { useEffect, useState } from 'react'
import { AccessibilityInfo } from 'react-native'

/**
 * Mengikuti pengaturan "Kurangi animasi". Efek samping: memasang pendengar
 * perubahan dan melepasnya saat komponen hilang.
 *
 * @returns `true` bila animasi harus dimatikan.
 */
export function useReduceMotion(): boolean {
  const [isReduced, setIsReduced] = useState(false)

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setIsReduced)
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setIsReduced)
    return () => subscription.remove()
  }, [])

  return isReduced
}
