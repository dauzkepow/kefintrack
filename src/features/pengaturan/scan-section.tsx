/** Kelompok "Scan dan chatbot" di Pengaturan (DESIGN L-14). */
import { View } from 'react-native'

import { AppText } from '@/components/app-text'
import { API_KEY_TEXT } from '@/constants/texts'
import { ApiKeyForm } from '@/features/pengaturan/api-key-form'

/**
 * Menampilkan judul kelompok dan kartu berisi isian API key. Tanpa props.
 *
 * @returns kelompok "Scan dan chatbot".
 */
export function ScanSection() {
  return (
    <View>
      <AppText variant="caption" tone="muted">
        {API_KEY_TEXT.group}
      </AppText>
      <View className="mt-2 rounded-2xl bg-surface p-4">
        <ApiKeyForm />
      </View>
    </View>
  )
}
