/** Area yang bisa diusap ke samping untuk mengganti periode (DESIGN L-04 urutan 4). */
import type { ReactNode } from 'react'
import { PanResponder, View } from 'react-native'

import { getSwipeStep, type PeriodStep } from '@/features/beranda/period-selection'

/** Prop SwipeArea: isi dan aksi geser. */
type SwipeAreaProps = {
  onShift: (step: PeriodStep) => void
  children: ReactNode
}

/**
 * Membungkus isi agar usapan mendatar mengganti periode; gulir tegak tetap milik isinya.
 * Usapan dari tepi layar tetap ditangani gestur kembali Android.
 *
 * @param props `onShift` dipanggil sekali saat jari diangkat; `children` isi area.
 * @returns tampilan yang memenuhi sisa ruang.
 */
export function SwipeArea({ onShift, children }: SwipeAreaProps) {
  const responder = PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_event, { dx, dy }) => getSwipeStep(dx, dy) !== null,
    onPanResponderRelease: (_event, { dx, dy }) => {
      const step = getSwipeStep(dx, dy)
      if (step !== null) onShift(step)
    },
  })

  return (
    <View testID="swipe-area" className="flex-1" {...responder.panHandlers}>
      {children}
    </View>
  )
}
