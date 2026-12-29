/** Baris geser periode Beranda (DESIGN L-04 urutan 4). */
import type { Icon } from 'phosphor-react-native'
import { CaretLeftIcon } from 'phosphor-react-native/src/icons/CaretLeft'
import { CaretRightIcon } from 'phosphor-react-native/src/icons/CaretRight'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/app-text'
import colors from '@/constants/colors'
import { ICON_SIZE } from '@/constants/layout'
import { HOME_TEXT } from '@/constants/texts'
import type { PeriodStep } from '@/features/beranda/period-selection'

// Lewat `style`, karena `className` akan menimpa gaya token milik AppText.
const CENTERED_TEXT = { textAlign: 'center' } as const

/** Prop StepButton: ikon, label pembaca layar, dan aksi. */
type StepButtonProps = {
  icon: Icon
  label: string
  onPress: () => void
}

/**
 * Menampilkan tombol bulat 48 dp berisi ikon.
 *
 * @param props `icon` panah; `label` untuk pembaca layar; `onPress` aksi.
 * @returns tombol.
 */
function StepButton({ icon: StepIcon, label, onPress }: StepButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="h-12 w-12 items-center justify-center rounded-full active:bg-surface-muted"
    >
      <StepIcon size={ICON_SIZE.button} color={colors.text.DEFAULT} />
    </Pressable>
  )
}

/** Prop PeriodNavigator: nama periode dan aksi geser. */
type PeriodNavigatorProps = {
  label: string
  onShift: (step: PeriodStep) => void
}

/**
 * Menampilkan tombol sebelumnya, nama periode, dan tombol berikutnya.
 *
 * @param props `label` nama periode; `onShift` dipanggil dengan arah geser.
 * @returns satu baris; nama panjang turun baris.
 */
export function PeriodNavigator({ label, onShift }: PeriodNavigatorProps) {
  return (
    <View className="flex-row items-center gap-2">
      <StepButton
        icon={CaretLeftIcon}
        label={HOME_TEXT.previousPeriod}
        onPress={() => onShift(-1)}
      />
      <View className="flex-1">
        <AppText variant="subtitle" accessibilityLiveRegion="polite" style={CENTERED_TEXT}>
          {label}
        </AppText>
      </View>
      <StepButton icon={CaretRightIcon} label={HOME_TEXT.nextPeriod} onPress={() => onShift(1)} />
    </View>
  )
}
