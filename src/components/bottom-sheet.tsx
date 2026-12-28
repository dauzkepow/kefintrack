/** Sheet bawah (DESIGN bagian 5 dan 8): tutup dengan usap ke bawah, ketuk luar, atau kembali. */
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  Animated,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type GestureResponderHandlers,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useReduceMotion } from '@/components/use-reduce-motion'
import {
  ELEVATION,
  SHEET_DURATION,
  SHEET_SWIPE_DISTANCE,
  SHEET_SWIPE_VELOCITY,
} from '@/constants/layout'

/** Gerak kecil di bawah ini masih dianggap ketukan pada isi sheet. */
const DRAG_START_DISTANCE = 8
/** Jarak isi terbawah dari garis gestur. */
const BOTTOM_GAP = 16

/** Prop BottomSheet: status buka, permintaan tutup, label latar, dan isi. */
type BottomSheetProps = {
  isVisible: boolean
  onClose: () => void
  closeLabel: string
  children: ReactNode
}

/** Prop SheetBackdrop: kemajuan gerak, label pembaca layar, dan permintaan tutup. */
type SheetBackdropProps = {
  progress: Animated.Value
  closeLabel: string
  onPress: () => void
}

/** Prop SheetPanel: geser vertikal, penanggap usap, dan isi. */
type SheetPanelProps = {
  translateY: Animated.AnimatedAddition<number>
  panHandlers: GestureResponderHandlers
  children: ReactNode
}

/**
 * Membuat penanggap usap ke bawah untuk sheet.
 *
 * @param drag nilai geser sheet; diubah selama jari bergerak.
 * @param onClose dipanggil bila usapan cukup jauh atau cepat.
 * @param isMotionReduced bila `true`, sheet kembali ke tempatnya tanpa gerak.
 * @returns PanResponder.
 */
function createSwipeResponder(drag: Animated.Value, onClose: () => void, isMotionReduced: boolean) {
  /** Mengembalikan sheet ke posisi terbuka setelah usapan yang tidak menutup. */
  const snapBack = () =>
    Animated.timing(drag, {
      toValue: 0,
      duration: isMotionReduced ? 0 : SHEET_DURATION.close,
      useNativeDriver: true,
    }).start()

  return PanResponder.create({
    // Versi "capture" supaya usapan yang dimulai di atas tombol tetap terbaca.
    onMoveShouldSetPanResponderCapture: (_event, { dx, dy }) =>
      dy > DRAG_START_DISTANCE && dy > Math.abs(dx),
    onPanResponderMove: (_event, { dy }) => drag.setValue(Math.max(0, dy)),
    onPanResponderRelease: (_event, { dy, vy }) => {
      if (dy > SHEET_SWIPE_DISTANCE || vy > SHEET_SWIPE_VELOCITY) onClose()
      else snapBack()
    },
    onPanResponderTerminate: snapBack,
  })
}

/**
 * Menjalankan gerak naik dan turun sheet, dan menahan Modal sampai gerak tutup selesai.
 *
 * @param isVisible apakah sheet diminta terbuka.
 * @param isMotionReduced bila `true`, gerak buka dan tutup berlangsung seketika.
 * @returns `isRendered` (Modal perlu ditampilkan), `progress` 0..1, dan `drag`.
 */
function useSheetAnimation(isVisible: boolean, isMotionReduced: boolean) {
  const [isRendered, setIsRendered] = useState(isVisible)
  const [progress] = useState(() => new Animated.Value(0))
  const [drag] = useState(() => new Animated.Value(0))
  // Diubah saat render agar Modal sudah terpasang sebelum gerak buka dimulai.
  if (isVisible && !isRendered) setIsRendered(true)

  useEffect(() => {
    if (isVisible) drag.setValue(0)
    const duration = isVisible ? SHEET_DURATION.open : SHEET_DURATION.close
    Animated.timing(progress, {
      toValue: isVisible ? 1 : 0,
      duration: isMotionReduced ? 0 : duration,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && !isVisible) setIsRendered(false)
    })
  }, [isVisible, isMotionReduced, progress, drag])

  return { isRendered, progress, drag }
}

/**
 * Latar gelap di balik sheet; memudar mengikuti gerak sheet dan menutup saat diketuk.
 *
 * @param props `progress` 0..1; `closeLabel` label pembaca layar; `onPress` permintaan menutup.
 * @returns lapisan selebar layar.
 */
function SheetBackdrop({ progress, closeLabel, onPress }: SheetBackdropProps) {
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: progress }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={closeLabel}
        onPress={onPress}
        className="flex-1 bg-text/40"
      />
    </Animated.View>
  )
}

/**
 * Panel yang menempel di bawah layar dan bisa diusap ke bawah.
 *
 * @param props `translateY` geser vertikal; `panHandlers` penanggap usap; `children` isi.
 * @returns panel; ketukan di luar panel diteruskan ke latar.
 */
function SheetPanel({ translateY, panHandlers, children }: SheetPanelProps) {
  const insets = useSafeAreaInsets()

  return (
    <View className="flex-1 justify-end" pointerEvents="box-none">
      <Animated.View
        accessibilityViewIsModal
        style={{ transform: [{ translateY }] }}
        {...panHandlers}
      >
        <View
          className="gap-4 rounded-t-3xl bg-surface px-4 pt-6"
          style={{ paddingBottom: insets.bottom + BOTTOM_GAP, elevation: ELEVATION }}
        >
          {children}
        </View>
      </Animated.View>
    </View>
  )
}

/**
 * Menampilkan panel dari bawah di atas latar gelap.
 *
 * @param props `isVisible` terbuka atau tidak; `onClose` permintaan menutup;
 *   `closeLabel` label pembaca layar untuk latar; `children` isi sheet.
 * @returns Modal berisi sheet, atau `null` bila tertutup.
 */
export function BottomSheet({ isVisible, onClose, closeLabel, children }: BottomSheetProps) {
  const { height } = useWindowDimensions()
  const isMotionReduced = useReduceMotion()
  const { isRendered, progress, drag } = useSheetAnimation(isVisible, isMotionReduced)
  const swipeResponder = useMemo(
    () => createSwipeResponder(drag, onClose, isMotionReduced),
    [drag, onClose, isMotionReduced],
  )

  if (!isRendered) return null

  const slide = progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] })

  return (
    <Modal
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="none"
      onRequestClose={onClose}
    >
      <SheetBackdrop progress={progress} closeLabel={closeLabel} onPress={onClose} />
      <SheetPanel translateY={Animated.add(slide, drag)} panHandlers={swipeResponder.panHandlers}>
        {children}
      </SheetPanel>
    </Modal>
  )
}
