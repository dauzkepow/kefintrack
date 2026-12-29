/** Kerangka bersama layar kunci: isi bergulir dengan jarak aman, dan pemberitahuan berikon. */
import { LockKeyIcon } from 'phosphor-react-native/src/icons/LockKey'
import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText } from '@/components/app-text'
import colors from '@/constants/colors'
import { FOOTER_GAP, ICON_SIZE } from '@/constants/layout'

// Lewat `style`, karena `className` akan menimpa gaya token milik AppText.
const CENTERED_TEXT = { textAlign: 'center' } as const

/** Prop LockScreenFrame: isi layar. */
type LockScreenFrameProps = {
  children: ReactNode
}

/** Prop LockNotice: judul, penjelasan, dan isi tambahan di bawahnya. */
type LockNoticeProps = {
  title: string
  message?: string
  children?: ReactNode
}

/**
 * Layar penuh yang bisa digulir, untuk layar pendek dengan huruf besar.
 *
 * @param props `children` isi, disebar dari atas ke bawah.
 * @returns layar berlatar aplikasi.
 */
export function LockScreenFrame({ children }: LockScreenFrameProps) {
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
      {children}
    </ScrollView>
  )
}

/**
 * Ikon gembok, judul, dan penjelasan di tengah layar.
 *
 * @param props `title`; `message` teks redup; `children` di bawahnya, misalnya pesan gagal.
 * @returns blok di tengah layar.
 */
export function LockNotice({ title, message, children }: LockNoticeProps) {
  return (
    <View className="flex-1 items-center justify-center gap-4">
      <LockKeyIcon size={ICON_SIZE.state} color={colors.warning.DEFAULT} />
      <AppText variant="title" accessibilityRole="header" style={CENTERED_TEXT}>
        {title}
      </AppText>
      {message && (
        <AppText tone="muted" style={CENTERED_TEXT}>
          {message}
        </AppText>
      )}
      {children}
    </View>
  )
}
