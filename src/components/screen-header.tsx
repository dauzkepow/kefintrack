/** Kepala layar di luar menu bawah: tombol kembali dan judul. */
import { ArrowLeftIcon } from 'phosphor-react-native/src/icons/ArrowLeft'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/app-text'
import colors from '@/constants/colors'
import { ICON_SIZE } from '@/constants/layout'

/** Prop ScreenHeader: judul, label tombol kembali, dan aksinya. */
type ScreenHeaderProps = {
  title: string
  backLabel: string
  onBack: () => void
}

/**
 * Menampilkan tombol kembali 48 dp dan judul; judul panjang turun baris.
 *
 * @param props `title` judul layar; `backLabel` untuk pembaca layar; `onBack` saat diketuk.
 * @returns kepala layar.
 */
export function ScreenHeader({ title, backLabel, onBack }: ScreenHeaderProps) {
  return (
    <View className="flex-row items-center gap-1 px-1 py-2">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={backLabel}
        onPress={onBack}
        className="h-12 w-12 items-center justify-center rounded-full active:bg-surface-muted"
      >
        <ArrowLeftIcon size={ICON_SIZE.button} color={colors.text.DEFAULT} />
      </Pressable>
      <View className="flex-1">
        <AppText variant="title" accessibilityRole="header">
          {title}
        </AppText>
      </View>
    </View>
  )
}
