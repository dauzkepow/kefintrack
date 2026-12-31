/** Gerak cubit untuk memperbesar dan satu jari untuk menggeser, tanpa pustaka tambahan. */
import { useState } from 'react'
import {
  Animated,
  PanResponder,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type PanResponderGestureState,
} from 'react-native'

import { MIN_ZOOM, getNextZoomView, type Fingers, type ZoomView } from '@/lib/zoom'

const FITTED: ZoomView = { scale: MIN_ZOOM, x: 0, y: 0 }

/** Membaca geseran dan jarak dua jari pertama. */
function readFingers(event: GestureResponderEvent, gesture: PanResponderGestureState): Fingers {
  const [first, second] = event.nativeEvent.touches
  const distance = second ? Math.hypot(second.pageX - first.pageX, second.pageY - first.pageY) : 0
  return { dx: gesture.dx, dy: gesture.dy, distance }
}

/**
 * Membuat pengendali cubit dan geser. Keadaannya disimpan di luar state React agar gerak jari
 * tidak memicu render ulang.
 *
 * @returns `panHandlers` untuk area sentuh, `onLayout` pencatat ukurannya, dan `style` berisi
 *   transform untuk `Animated.Image`.
 */
function createPinchZoom() {
  const scale = new Animated.Value(MIN_ZOOM)
  const translateX = new Animated.Value(0)
  const translateY = new Animated.Value(0)
  let size = { width: 0, height: 0 }
  let view = FITTED
  let start = FITTED
  let from: Fingers = { dx: 0, dy: 0, distance: 0 }
  let fingerCount = 0

  const responder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => {
      fingerCount = 0
    },
    onPanResponderMove: (event, gesture) => {
      const to = readFingers(event, gesture)
      // Jari bertambah atau berkurang: mulai dari posisi sekarang agar foto tidak melompat.
      if (event.nativeEvent.touches.length !== fingerCount) {
        fingerCount = event.nativeEvent.touches.length
        start = view
        from = to
        return
      }
      view = getNextZoomView(start, { from, to }, size)
      scale.setValue(view.scale)
      translateX.setValue(view.x)
      translateY.setValue(view.y)
    },
  })

  return {
    panHandlers: responder.panHandlers,
    onLayout: ({ nativeEvent }: LayoutChangeEvent) => {
      size = nativeEvent.layout
    },
    style: { transform: [{ translateX }, { translateY }, { scale }] },
  }
}

/**
 * Menyediakan satu pengendali perbesar selama komponen hidup.
 *
 * @returns lihat `createPinchZoom`.
 */
export function usePinchZoom() {
  const [zoom] = useState(createPinchZoom)
  return zoom
}
