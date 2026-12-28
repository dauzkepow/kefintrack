/** Chip pilihan berikon (DESIGN bagian 5). */
import type { Icon } from 'phosphor-react-native'
import { CheckIcon } from 'phosphor-react-native/src/icons/Check'
import { Pressable } from 'react-native'

import { AppText } from '@/components/app-text'
import colors from '@/constants/colors'
import { ICON_SIZE } from '@/constants/layout'

/** Prop Chip: nama, ikon, status terpilih, dan aksi. */
type ChipProps = {
  label: string
  icon: Icon
  isSelected: boolean
  onPress: () => void
}

/**
 * Menampilkan satu chip; yang terpilih berlatar lembut dan bercentang.
 *
 * @param props `label` teks; `icon` ikon Phosphor; `isSelected`; `onPress` aksi.
 * @returns chip.
 */
export function Chip({ label, icon: ChipIcon, isSelected, onPress }: ChipProps) {
  const look = isSelected
    ? 'border-primary bg-primary-soft'
    : 'border-border bg-surface active:bg-surface-muted'

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected }}
      onPress={onPress}
      className={`min-h-12 flex-row items-center gap-2 rounded-full border px-3 ${look}`}
    >
      <ChipIcon size={ICON_SIZE.inline} color={colors.primary.pressed} />
      <AppText variant="caption">{label}</AppText>
      {isSelected && <CheckIcon size={ICON_SIZE.inline} color={colors.primary.pressed} />}
    </Pressable>
  )
}
