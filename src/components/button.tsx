/** Tombol bulat lebar dengan ikon (DESIGN bagian 5). */
import type { Icon } from 'phosphor-react-native'
import { Pressable } from 'react-native'

import { AppText } from '@/components/app-text'
import colors from '@/constants/colors'
import { ICON_SIZE } from '@/constants/layout'

const VARIANTS = {
  primary: {
    container: 'bg-primary active:bg-primary-pressed',
    tone: 'onPrimary',
    iconColor: colors.surface.DEFAULT,
  },
  secondary: {
    container: 'bg-primary-soft',
    tone: 'onSoft',
    iconColor: colors.primary.pressed,
  },
} as const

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
 * Menampilkan tombol utama atau kedua; mengecil sedikit saat ditekan.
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
  const { container, tone, iconColor } = VARIANTS[variant]

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`flex-row items-center justify-center gap-2 rounded-full px-4 active:scale-pressed ${SIZE_CLASSES[size]} ${container}`}
    >
      <ButtonIcon size={ICON_SIZE.button} color={iconColor} />
      <AppText variant="button" tone={tone}>
        {label}
      </AppText>
    </Pressable>
  )
}
