/** Layar Pengaturan (L-14); baru kelompok "Profil", "Keamanan", "Scan dan chatbot", dan "Catatan", sisanya dikerjakan di task lain. */
import { CaretRightIcon } from 'phosphor-react-native/src/icons/CaretRight'
import { KeyboardAvoidingView, Pressable, ScrollView, View } from 'react-native'

import { AppText } from '@/components/app-text'
import { Screen } from '@/components/screen'
import colors from '@/constants/colors'
import { ICON_SIZE } from '@/constants/layout'
import { CATEGORY_TEXT, MENU_TEXT } from '@/constants/texts'
import { DevDataSection } from '@/features/dev/dev-data-section'
import { openCategories } from '@/features/kategori/open-categories'
import { ProfileSection } from '@/features/pengaturan/profile-section'
import { ScanSection } from '@/features/pengaturan/scan-section'
import { SecuritySection } from '@/features/pengaturan/security-section'

/**
 * Menampilkan judul, isian nama panggilan, pengaturan kunci, isian API key, dan baris
 * "Kelola kategori". Tanpa props.
 *
 * @returns layar Pengaturan.
 */
export default function SettingsScreen() {
  return (
    <Screen title={MENU_TEXT.settings}>
      {/* `padding` menjaga isian di bagian bawah tidak tertutup keyboard. */}
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        {/* Tetap bisa digulir dan diketuk saat keyboard terbuka atau huruf diperbesar. */}
        <ScrollView contentContainerClassName="gap-6 pb-4" keyboardShouldPersistTaps="handled">
          <ProfileSection />
          <SecuritySection />
          <ScanSection />
          <View>
            <AppText variant="caption" tone="muted">
              {CATEGORY_TEXT.settingsGroup}
            </AppText>
            <Pressable
              accessibilityRole="button"
              onPress={() => openCategories('expense')}
              className="mt-2 min-h-14 flex-row items-center justify-between rounded-2xl bg-surface px-4 active:bg-surface-muted"
            >
              <AppText>{CATEGORY_TEXT.title}</AppText>
              <CaretRightIcon size={ICON_SIZE.inline} color={colors.text.muted} />
            </Pressable>
          </View>
          {/* Kosong di luar varian dev. */}
          <DevDataSection />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  )
}
