/** Tombol bulat lebar, dengan ikon opsional dan keadaan memuat (DESIGN bagian 5). */
import type { Icon } from 'phosphor-react-native'
import { ActivityIndicator } from 'react-native'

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

const DANGER_LOOK = { ...PRIMARY_LOOK, container: 'bg-danger' } as const

const TEXT_LOOK = {
  container: 'bg-transparent',
  tone: 'primary',
  iconColor: colors.primary.DEFAULT,
} as const

const DANGER_TEXT_LOOK = {
  container: 'bg-transparent',
  tone: 'danger',
  iconColor: colors.danger.DEFAULT,
} as const

const VARIANTS = {
  primary: PRIMARY_LOOK,
  secondary: SECONDARY_LOOK,
  danger: DANGER_LOOK,
  text: TEXT_LOOK,
  dangerText: DANGER_TEXT_LOOK,
}

// Semua variasi memakai `primary-pressed` saat ditekan, jadi teks dan ikon ikut putih agar terbaca.
const PRESSED_LOOK = { ...PRIMARY_LOOK, container: 'bg-primary-pressed' } as const

const SIZE_CLASSES = { default: 'min-h-button', large: 'min-h-button-large' }

/** Prop Button: label, ikon, variasi, tinggi, keadaan memuat, dan aksi. */
type ButtonProps = {
  label: string
  icon?: Icon
  variant?: keyof typeof VARIANTS
  size?: keyof typeof SIZE_CLASSES
  isLoading?: boolean
  onPress?: () => void
}

/**
 * Menampilkan tombol; berubah warna dan mengecil sedikit saat ditekan.
 *
 * @param props `label` teks (saat memuat isi dengan teks kerja), `icon` ikon Phosphor,
 *   `variant` warna, `size` tinggi (52 atau 72), `isLoading` menampilkan putaran dan
 *   menolak ketukan, `onPress` aksi (boleh kosong bila fiturnya belum ada).
 * @returns elemen tombol.
 */
export function Button({
  label,
  icon: ButtonIcon,
  variant = 'primary',
  size = 'default',
  isLoading = false,
  onPress,
}: ButtonProps) {
  /** Memilih warna tombol menurut status tekan. */
  const getLook = (isPressed: boolean) => (isPressed ? PRESSED_LOOK : VARIANTS[variant])

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled: isLoading, busy: isLoading }}
      disabled={isLoading}
      onPress={onPress}
      getClassName={(isPressed) =>
        `flex-row items-center justify-center gap-2 rounded-full px-4 ${SIZE_CLASSES[size]} ${getLook(isPressed).container}`
      }
    >
      {(isPressed) => (
        <>
          {isLoading && <ActivityIndicator color={getLook(isPressed).iconColor} />}
          {!isLoading && ButtonIcon && (
            <ButtonIcon size={ICON_SIZE.button} color={getLook(isPressed).iconColor} />
          )}
          <AppText variant="button" tone={getLook(isPressed).tone}>
            {label}
          </AppText>
        </>
      )}
    </PressableScale>
  )
}
