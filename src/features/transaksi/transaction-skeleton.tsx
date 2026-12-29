/** Kerangka memuat daftar transaksi (DESIGN bagian 6). */
import { useEffect, useState } from 'react'
import { View } from 'react-native'

import { SKELETON_DELAY, SKELETON_ROW_COUNT } from '@/constants/layout'

const ROW_KEYS = Array.from({ length: SKELETON_ROW_COUNT }, (_, i) => i)

/**
 * Menampilkan kotak abu tanpa kilau, hanya bila memuat lebih dari 0,3 detik agar layar
 * tidak berkedip pada pembacaan cepat. Tanpa props.
 *
 * @returns lima baris kerangka, atau `null` sebelum jedanya lewat.
 */
export function TransactionSkeleton() {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), SKELETON_DELAY)
    return () => clearTimeout(timer)
  }, [])

  if (!isVisible) return null

  return (
    <View testID="transaction-skeleton" className="rounded-2xl bg-surface px-4">
      {ROW_KEYS.map((key) => (
        <View key={key} className="min-h-16 flex-row items-center gap-3">
          <View className="h-10 w-10 rounded-lg bg-surface-muted" />
          <View className="flex-1 gap-2">
            <View className="h-4 w-1/2 rounded-lg bg-surface-muted" />
            <View className="h-3 w-1/3 rounded-lg bg-surface-muted" />
          </View>
          <View className="h-4 w-20 rounded-lg bg-surface-muted" />
        </View>
      ))}
    </View>
  )
}
