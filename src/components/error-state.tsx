/** Keadaan gagal satu layar penuh: ikon, judul, dan satu tombol (DESIGN bagian 5). */
import { WarningCircle, type Icon } from 'phosphor-react-native'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText } from '@/components/app-text'
import { Button } from '@/components/button'
import colors from '@/constants/colors'
import { ICON_SIZE } from '@/constants/layout'

// Lewat `style`, karena `className` akan menimpa gaya token milik AppText.
const CENTERED_TEXT = { textAlign: 'center' } as const

/** Prop ErrorState: judul masalah dan satu jalan keluar. */
type ErrorStateProps = {
  title: string
  actionLabel: string
  actionIcon: Icon
  onAction: () => void
}

/**
 * Menampilkan kegagalan dengan tombol di bagian bawah agar terjangkau jempol.
 *
 * @param props `title` masalahnya; `actionLabel`, `actionIcon`, `onAction` tombolnya.
 * @returns tampilan satu layar penuh.
 */
export function ErrorState({ title, actionLabel, actionIcon, onAction }: ErrorStateProps) {
  const insets = useSafeAreaInsets()

  return (
    <View
      className="flex-1 bg-bg px-4"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <View className="flex-1 items-center justify-center gap-4">
        <WarningCircle size={ICON_SIZE.state} color={colors.danger.DEFAULT} />
        <AppText variant="title" accessibilityRole="header" style={CENTERED_TEXT}>
          {title}
        </AppText>
      </View>
      <View className="py-4">
        <Button label={actionLabel} icon={actionIcon} onPress={onAction} />
      </View>
    </View>
  )
}
