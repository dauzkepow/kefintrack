/** Pudar-muncul isi saat periode diganti (DESIGN bagian 8). */
import { useEffect, useState, type ReactNode } from 'react'
import { Animated } from 'react-native'

import { useReduceMotion } from '@/components/use-reduce-motion'
import { PERIOD_FADE_DURATION } from '@/constants/layout'

const FILL_PARENT = { flexGrow: 1 }

/** Prop FadeIn: isi yang dimunculkan. */
type FadeInProps = {
  children: ReactNode
}

/**
 * Memunculkan isinya perlahan setiap dipasang; beri `key` baru untuk mengulang.
 *
 * @param props `children` isi.
 * @returns pembungkus beranimasi. Efek samping: menjalankan animasi opasitas, seketika bila
 *   "Kurangi animasi" aktif.
 */
export function FadeIn({ children }: FadeInProps) {
  const [opacity] = useState(() => new Animated.Value(0))
  const isMotionReduced = useReduceMotion()

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: isMotionReduced ? 0 : PERIOD_FADE_DURATION,
      useNativeDriver: true,
    }).start()
  }, [opacity, isMotionReduced])

  return <Animated.View style={[FILL_PARENT, { opacity }]}>{children}</Animated.View>
}
