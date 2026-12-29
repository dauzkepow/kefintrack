/** Kelompok "Profil" di Pengaturan (DESIGN L-14). */
import { useState } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/app-text'
import { PROFILE_TEXT } from '@/constants/texts'
import { NicknameForm } from '@/features/pengaturan/nickname-form'

/**
 * Menampilkan judul kelompok dan kartu berisi isian nama. Tanpa props.
 *
 * @returns kelompok "Profil".
 */
export function ProfileSection() {
  const [attempt, setAttempt] = useState(0)

  return (
    <View>
      <AppText variant="caption" tone="muted">
        {PROFILE_TEXT.group}
      </AppText>
      <View className="mt-2 rounded-2xl bg-surface p-4">
        {/* `key` memasang ulang, satu-satunya cara mengosongkan error `useLiveQuery`. */}
        <NicknameForm key={attempt} onRetry={() => setAttempt((previous) => previous + 1)} />
      </View>
    </View>
  )
}
