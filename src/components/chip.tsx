/** Chip pilihan berikon (DESIGN bagian 5). */
import type { Icon } from 'phosphor-react-native'
import { CheckIcon } from 'phosphor-react-native/src/icons/Check'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/app-text'
import colors from '@/constants/colors'
import { ICON_SIZE } from '@/constants/layout'

/** Prop Chip: nama, ikon, status terpilih (kosong untuk chip aksi), dan aksi. */
type ChipProps = {
  label: string
  icon: Icon
  isSelected?: boolean
  onPress: () => void
}

/**
 * Menampilkan satu chip; yang terpilih berlatar lembut dan bercentang. Tanpa `isSelected`
 * chip menjadi tombol biasa, bukan pilihan.
 *
 * @param props `label` teks; `icon` ikon Phosphor; `isSelected` bila berupa pilihan;
 *   `onPress` aksi.
 * @returns chip.
 */
export function Chip({ label, icon: ChipIcon, isSelected, onPress }: ChipProps) {
  const look = isSelected
    ? 'border-primary bg-primary-soft'
    : 'border-border bg-surface active:bg-surface-muted'

  return (
    <Pressable
      accessibilityRole={isSelected === undefined ? 'button' : 'radio'}
      accessibilityState={isSelected === undefined ? undefined : { checked: isSelected }}
      onPress={onPress}
      className={`min-h-12 max-w-full flex-row items-center gap-2 rounded-full border px-3 ${look}`}
    >
      <ChipIcon size={ICON_SIZE.inline} color={colors.primary.pressed} />
      {/* Nama panjang turun baris di layar sempit, tidak keluar layar. */}
      <View className="shrink">
        <AppText variant="caption">{label}</AppText>
      </View>
      {isSelected && <CheckIcon size={ICON_SIZE.inline} color={colors.primary.pressed} />}
    </Pressable>
  )
}
