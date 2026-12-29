/** Isi keadaan kosong atau gagal: ikon, judul, dan satu tombol (DESIGN bagian 5). */
import type { Icon } from 'phosphor-react-native'
import { View } from 'react-native'

import { AppText } from '@/components/app-text'
import { Button } from '@/components/button'
import { ICON_SIZE } from '@/constants/layout'

// Lewat `style`, karena `className` akan menimpa gaya token milik AppText.
const CENTERED_TEXT = { textAlign: 'center' } as const

/** Prop StateMessage: ikon beserta warnanya, judul, dan satu tombol. */
export type StateMessageProps = {
  icon: Icon
  iconColor: string
  title: string
  actionLabel: string
  actionIcon: Icon
  onAction: () => void
}

/**
 * Mengisi ruang yang tersedia: judul di tengah, tombol di bawah agar terjangkau jempol.
 *
 * @param props `icon` dan `iconColor` gambar 48 dp; `title` pesan; `actionLabel`,
 *   `actionIcon`, `onAction` tombolnya.
 * @returns tampilan yang memenuhi induknya.
 */
export function StateMessage({
  icon: StateIcon,
  iconColor,
  title,
  actionLabel,
  actionIcon,
  onAction,
}: StateMessageProps) {
  return (
    <View className="flex-1">
      <View className="flex-1 items-center justify-center gap-4">
        <StateIcon size={ICON_SIZE.state} color={iconColor} />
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
