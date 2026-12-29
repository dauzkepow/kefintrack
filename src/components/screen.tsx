/** Kerangka layar menu: latar, area aman atas, dan judul atau kepala khusus. */
import type { ReactNode } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText } from '@/components/app-text'

/** Prop Screen: judul teks atau kepala khusus (salah satu), dan isi layar. */
type ScreenProps = ({ title: string; header?: never } | { title?: never; header: ReactNode }) & {
  children?: ReactNode
}

/**
 * Membungkus isi layar dengan latar `bg` dan kepala di bawah status bar.
 *
 * @param props `title` judul layar, atau `header` pengganti judul; `children` isi layar (boleh kosong).
 * @returns tampilan satu layar penuh.
 */
export function Screen({ title, header, children }: ScreenProps) {
  const insets = useSafeAreaInsets()

  return (
    <View className="flex-1 bg-bg px-4" style={{ paddingTop: insets.top }}>
      <View className="py-4">
        {header ?? (
          <AppText variant="title" accessibilityRole="header">
            {title}
          </AppText>
        )}
      </View>
      {children}
    </View>
  )
}
