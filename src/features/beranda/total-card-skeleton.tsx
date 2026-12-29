/** Kerangka memuat kartu total dan grafik (DESIGN bagian 6). */
import { useEffect, useState } from 'react'
import { View } from 'react-native'

import { DONUT_SIZE, DONUT_THICKNESS, SKELETON_DELAY } from '@/constants/layout'

const ROW_KEYS = ['income', 'expense']

/**
 * Menampilkan kotak abu seukuran kartu total dan cincin abu seukuran grafik, hanya bila memuat lebih dari 0,3 detik agar
 * layar tidak berkedip. Tanpa props.
 *
 * @returns kerangka, atau `null` sebelum jedanya lewat.
 */
export function TotalCardSkeleton() {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), SKELETON_DELAY)
    return () => clearTimeout(timer)
  }, [])

  if (!isVisible) return null

  return (
    <View testID="total-card-skeleton" className="gap-4">
      <View className="rounded-3xl bg-surface px-4 py-1">
        {ROW_KEYS.map((key) => (
          <View key={key} className="gap-2 py-3">
            <View className="h-5 w-1/3 rounded-lg bg-surface-muted" />
            <View className="h-9 w-2/3 rounded-lg bg-surface-muted" />
          </View>
        ))}
      </View>
      <View
        className="self-center rounded-full border-surface-muted"
        style={{ width: DONUT_SIZE, height: DONUT_SIZE, borderWidth: DONUT_THICKNESS }}
      />
    </View>
  )
}
