/** Layar Pengaturan (L-14); baru kelompok "Catatan", kelompok lain dikerjakan di task lain. */
import { CaretRightIcon } from 'phosphor-react-native/src/icons/CaretRight'
import { Pressable } from 'react-native'

import { AppText } from '@/components/app-text'
import { Screen } from '@/components/screen'
import colors from '@/constants/colors'
import { ICON_SIZE } from '@/constants/layout'
import { CATEGORY_TEXT, MENU_TEXT } from '@/constants/texts'
import { openCategories } from '@/features/kategori/open-categories'

/**
 * Menampilkan judul dan baris "Kelola kategori". Tanpa props.
 *
 * @returns layar Pengaturan.
 */
export default function SettingsScreen() {
  return (
    <Screen title={MENU_TEXT.settings}>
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
    </Screen>
  )
}
