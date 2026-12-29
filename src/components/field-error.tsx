/** Pesan kesalahan di bawah isian, dengan ikon (DESIGN bagian 5). */
import { WarningCircleIcon } from 'phosphor-react-native/src/icons/WarningCircle'
import { View } from 'react-native'

import { AppText } from '@/components/app-text'
import colors from '@/constants/colors'
import { ICON_SIZE } from '@/constants/layout'

/** Prop FieldError: pesan yang ditampilkan. */
type FieldErrorProps = {
  message?: string
}

/**
 * Menampilkan pesan error yang juga dibacakan pembaca layar.
 *
 * @param props `message` teks; tanpa ini tidak menampilkan apa pun.
 * @returns baris ikon dan teks merah, atau `null`.
 */
export function FieldError({ message }: FieldErrorProps) {
  if (!message) return null

  return (
    <View accessibilityLiveRegion="polite" className="flex-row items-center gap-1">
      <WarningCircleIcon size={ICON_SIZE.inline} color={colors.danger.DEFAULT} />
      <View className="flex-1">
        <AppText variant="caption" tone="danger">
          {message}
        </AppText>
      </View>
    </View>
  )
}
