/** Tombol potret bulat 72 dp (DESIGN L-10). */
import { View } from 'react-native'

import { PressableScale } from '@/components/pressable-scale'
import { SCAN_TEXT } from '@/constants/texts'

/** Prop ShutterButton: status nonaktif dan aksi potret. */
type ShutterButtonProps = {
  isDisabled: boolean
  onPress: () => void
}

/**
 * Menampilkan tombol potret tanpa teks, berlabel untuk pembaca layar.
 *
 * @param props `isDisabled` menolak ketukan (kamera belum siap); `onPress` saat diketuk.
 * @returns elemen tombol.
 */
export function ShutterButton({ isDisabled, onPress }: ShutterButtonProps) {
  /** Memilih warna isi menurut keadaan. */
  const getBackground = (isPressed: boolean) => {
    if (isDisabled) return 'bg-disabled'
    return isPressed ? 'bg-primary-pressed' : 'bg-primary'
  }

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={SCAN_TEXT.capture}
      accessibilityState={{ disabled: isDisabled }}
      disabled={isDisabled}
      onPress={onPress}
      getClassName={(isPressed) =>
        `h-shutter w-shutter items-center justify-center rounded-full border-4 border-surface ${getBackground(isPressed)}`
      }
    >
      {() => <View className="h-12 w-12 rounded-full bg-surface" />}
    </PressableScale>
  )
}
