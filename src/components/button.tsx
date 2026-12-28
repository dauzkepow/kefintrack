/** Tombol bulat lebar dengan ikon (DESIGN bagian 5). */
import type { Icon } from 'phosphor-react-native'

import { AppText } from '@/components/app-text'
import { PressableScale } from '@/components/pressable-scale'
import colors from '@/constants/colors'
import { ICON_SIZE } from '@/constants/layout'

const PRIMARY_LOOK = {
  container: 'bg-primary',
  tone: 'onPrimary',
  iconColor: colors.surface.DEFAULT,
} as const

const SECONDARY_LOOK = {
  container: 'bg-primary-soft',
  tone: 'onSoft',
  iconColor: colors.primary.pressed,
} as const

const VARIANTS = { primary: PRIMARY_LOOK, secondary: SECONDARY_LOOK }

// Semua variasi memakai `primary-pressed` saat ditekan, jadi teks dan ikon ikut putih agar terbaca.
const PRESSED_LOOK = { ...PRIMARY_LOOK, container: 'bg-primary-pressed' } as const

const SIZE_CLASSES = { default: 'min-h-button', large: 'min-h-button-large' }

/** Prop Button: label, ikon, variasi, tinggi, dan aksi. */
type ButtonProps = {
  label: string
  icon: Icon
  variant?: keyof typeof VARIANTS
  size?: keyof typeof SIZE_CLASSES
  onPress?: () => void
}

/**
 * Menampilkan tombol utama atau kedua; berubah warna dan mengecil sedikit saat ditekan.
 *
 * @param props `label` teks, `icon` ikon Phosphor, `variant` warna, `size` tinggi
 *   (52 atau 72), `onPress` aksi (boleh kosong bila fiturnya belum ada).
 * @returns elemen tombol.
 */
export function Button({
  label,
  icon: ButtonIcon,
  variant = 'primary',
  size = 'default',
  onPress,
}: ButtonProps) {
  /** Memilih warna tombol menurut status tekan. */
  const getLook = (isPressed: boolean) => (isPressed ? PRESSED_LOOK : VARIANTS[variant])

  return (
    <PressableScale
      accessibilityRole="button"
      onPress={onPress}
      getClassName={(isPressed) =>
        `flex-row items-center justify-center gap-2 rounded-full px-4 ${SIZE_CLASSES[size]} ${getLook(isPressed).container}`
      }
    >
      {(isPressed) => (
        <>
          <ButtonIcon size={ICON_SIZE.button} color={getLook(isPressed).iconColor} />
          <AppText variant="button" tone={getLook(isPressed).tone}>
            {label}
          </AppText>
        </>
      )}
    </PressableScale>
  )
}
