/** Dasar tombol: gerak tekan dan garis fokus (DESIGN bagian 5 dan 8). */
import { useState, type ReactNode } from 'react'
import { Animated, Pressable, View, type PressableProps } from 'react-native'

import { useReduceMotion } from '@/components/use-reduce-motion'
import { PRESS_DURATION, PRESSED_SCALE } from '@/constants/layout'

/** Prop PressableScale: prop Pressable, dengan kelas dan isi yang mengikuti status tekan. */
type PressableScaleProps = Omit<
  PressableProps,
  'children' | 'onPressIn' | 'onPressOut' | 'onFocus' | 'onBlur'
> & {
  getClassName: (isPressed: boolean) => string
  children: (isPressed: boolean) => ReactNode
}

/**
 * Tombol yang mengecil saat ditekan dan diberi garis saat mendapat fokus (keyboard
 * atau D-pad). Efek samping: menjalankan animasi skala; seketika bila "Kurangi animasi".
 *
 * @param props `getClassName` kelas tombol menurut status tekan; `children` isi tombol
 *   menurut status tekan; prop `Pressable` lainnya (`onPress`, `style`, aksesibilitas).
 * @returns elemen tombol, selalu bersudut bulat penuh.
 */
export function PressableScale({ getClassName, children, ...pressableProps }: PressableScaleProps) {
  const [isPressed, setIsPressed] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const [scale] = useState(() => new Animated.Value(1))
  const isMotionReduced = useReduceMotion()

  /** Mengganti status tekan dan menggerakkan skala ke ukuran yang sesuai. */
  const changePressed = (nextIsPressed: boolean) => {
    setIsPressed(nextIsPressed)
    Animated.timing(scale, {
      toValue: nextIsPressed ? PRESSED_SCALE : 1,
      duration: isMotionReduced ? 0 : PRESS_DURATION,
      useNativeDriver: true,
    }).start()
  }

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        {...pressableProps}
        onPressIn={() => changePressed(true)}
        onPressOut={() => changePressed(false)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        className={getClassName(isPressed)}
      >
        {children(isPressed)}
      </Pressable>
      {/* Lapisan di luar tombol (2 dp jarak + 2 dp garis) agar tata letak tidak bergeser. */}
      {isFocused && (
        <View
          testID="focus-ring"
          pointerEvents="none"
          className="absolute -inset-1 rounded-full border-2 border-primary"
        />
      )}
    </Animated.View>
  )
}
