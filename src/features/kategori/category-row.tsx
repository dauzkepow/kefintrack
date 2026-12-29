/** Satu baris kategori di layar kelola (DESIGN L-09). */
import type { Icon } from 'phosphor-react-native'
import { PencilSimpleIcon } from 'phosphor-react-native/src/icons/PencilSimple'
import { TrashIcon } from 'phosphor-react-native/src/icons/Trash'
import { createElement } from 'react'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/app-text'
import colors from '@/constants/colors'
import { ICON_SIZE } from '@/constants/layout'
import { CATEGORY_TEXT } from '@/constants/texts'
import { getCategoryIcon } from '@/features/transaksi/category-icons'
import { canDeleteCategory, canRenameCategory } from '@/lib/category-types'
import type { Category } from '@/services/categories'

/** Prop RowAction: ikon, warnanya, label pembaca layar, dan aksi. */
type RowActionProps = {
  icon: Icon
  color: string
  label: string
  onPress: () => void
}

/** Prop CategoryRow: kategori dan dua aksinya. */
type CategoryRowProps = {
  category: Category
  onRename: (category: Category) => void
  onDelete: (category: Category) => void
}

/**
 * Tombol ikon 48 dp di ujung baris.
 *
 * @param props `icon` ikon Phosphor; `color`; `label` untuk pembaca layar; `onPress`.
 * @returns tombol.
 */
function RowAction({ icon: ActionIcon, color, label, onPress }: RowActionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="h-12 w-12 items-center justify-center rounded-full active:bg-surface-muted"
    >
      <ActionIcon size={ICON_SIZE.button} color={color} />
    </Pressable>
  )
}

/**
 * Menampilkan ikon, nama (turun baris bila panjang), lalu tombol ubah dan hapus. Tombol yang
 * tidak diizinkan untuk kategori sistem tidak ditampilkan.
 *
 * @param props `category` isi baris; `onRename` dan `onDelete` dipanggil dengan kategorinya.
 * @returns baris setinggi minimal 64.
 */
export function CategoryRow({ category, onRename, onDelete }: CategoryRowProps) {
  const { name, systemKey } = category

  return (
    <View className="min-h-16 flex-row items-center gap-3 rounded-2xl bg-surface px-4 py-2">
      <View className="h-10 w-10 items-center justify-center rounded-lg bg-primary-soft">
        {/* `createElement` karena ikonnya dipilih dari data, bukan komponen baru saat render. */}
        {createElement(getCategoryIcon(category), {
          size: ICON_SIZE.inline,
          color: colors.primary.pressed,
        })}
      </View>
      <View className="flex-1">
        <AppText variant="button">{name}</AppText>
      </View>
      <View className="flex-row">
        {canRenameCategory(systemKey) && (
          <RowAction
            icon={PencilSimpleIcon}
            color={colors.primary.DEFAULT}
            label={`${CATEGORY_TEXT.edit} ${name}`}
            onPress={() => onRename(category)}
          />
        )}
        {canDeleteCategory(systemKey) && (
          <RowAction
            icon={TrashIcon}
            color={colors.danger.DEFAULT}
            label={`${CATEGORY_TEXT.delete} ${name}`}
            onPress={() => onDelete(category)}
          />
        )}
      </View>
    </View>
  )
}
