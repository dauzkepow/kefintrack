/** Layar saat PIN pernah dibuat tetapi datanya hilang atau rusak (kunci Keystore hilang). */
import { ArrowClockwise, LockKey } from 'phosphor-react-native'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText } from '@/components/app-text'
import { Button } from '@/components/button'
import colors from '@/constants/colors'
import { FOOTER_GAP, ICON_SIZE } from '@/constants/layout'
import { DATABASE_TEXT, PIN_TEXT } from '@/constants/texts'

// Lewat `style`, karena `className` akan menimpa gaya token milik AppText.
const CENTERED_TEXT = { textAlign: 'center' } as const

/** Prop LostPinScreen: dua jalan keluar. */
type LostPinScreenProps = {
  onCreate: () => void
  onRetry: () => void
}

/**
 * Memberi tahu bahwa PIN lama tidak bisa dibaca. Data tidak dihapus dan tidak ditampilkan
 * sebelum PIN baru dibuat.
 *
 * @param props `onCreate` membuat PIN baru; `onRetry` membaca ulang.
 * @returns layar penuh.
 */
export function LostPinScreen({ onCreate, onRetry }: LostPinScreenProps) {
  const insets = useSafeAreaInsets()

  return (
    <ScrollView
      className="flex-1 bg-bg"
      contentContainerClassName="grow justify-between gap-6 px-4"
      contentContainerStyle={{
        paddingTop: insets.top + FOOTER_GAP,
        paddingBottom: insets.bottom + FOOTER_GAP,
      }}
    >
      <View className="flex-1 items-center justify-center gap-4">
        <LockKey size={ICON_SIZE.state} color={colors.warning.DEFAULT} />
        <AppText variant="title" accessibilityRole="header" style={CENTERED_TEXT}>
          {PIN_TEXT.lostTitle}
        </AppText>
        <AppText tone="muted" style={CENTERED_TEXT}>
          {PIN_TEXT.lostMessage}
        </AppText>
      </View>
      <View className="gap-3">
        <Button
          label={DATABASE_TEXT.retry}
          icon={ArrowClockwise}
          variant="text"
          onPress={onRetry}
        />
        <Button label={PIN_TEXT.lostCreate} onPress={onCreate} />
      </View>
    </ScrollView>
  )
}
