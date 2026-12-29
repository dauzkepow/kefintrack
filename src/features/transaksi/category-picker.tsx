/** Pilihan kategori di form transaksi (DESIGN L-07). */
import { PencilSimpleIcon } from 'phosphor-react-native/src/icons/PencilSimple'
import { useEffect } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/app-text'
import { Button } from '@/components/button'
import { Chip } from '@/components/chip'
import { FieldError } from '@/components/field-error'
import { CATEGORY_TEXT, DATABASE_TEXT, FORM_TEXT } from '@/constants/texts'
import { openCategories } from '@/features/kategori/open-categories'
import { useCategories } from '@/features/kategori/use-categories'
import { getCategoryIcon } from '@/features/transaksi/category-icons'
import type { CategoryType } from '@/lib/category-types'

/** Prop CategoryPicker: jenis, pilihan sekarang, dan aksi pilih. */
type CategoryPickerProps = {
  type: CategoryType
  selectedId?: number
  onSelect: (categoryId?: number) => void
}

/**
 * Menampilkan chip kategori yang turun baris, ditutup chip "Kelola". "Lainnya" terpilih bila
 * `selectedId` kosong, juga setelah kategori terpilih dihapus.
 * Saat gagal dibaca, transaksi tetap bisa disimpan sebagai "Lainnya".
 *
 * @param props `type` jenis kategori; `selectedId` pilihan; `onSelect` dipanggil dengan id,
 *   atau `undefined` untuk "Lainnya".
 * @returns label dan chip, atau pesan gagal dengan "Coba lagi". Efek samping: "Kelola"
 *   membuka layar kelola kategori.
 */
export function CategoryPicker({ type, selectedId, onSelect }: CategoryPickerProps) {
  const { categories, isLoaded, isFailed, retry } = useCategories(type)
  // Tanpa ini form tetap menunjuk kategori yang sudah dihapus lewat "Kelola", dan gagal disimpan.
  const isSelectionGone =
    isLoaded &&
    !isFailed &&
    selectedId !== undefined &&
    !categories.some((category) => category.id === selectedId)

  useEffect(() => {
    if (isSelectionGone) onSelect(undefined)
  }, [isSelectionGone, onSelect])

  return (
    <View className="gap-1">
      <AppText variant="caption" tone="muted">
        {FORM_TEXT.category}
      </AppText>
      {isFailed && (
        <>
          <FieldError message={CATEGORY_TEXT.readFailed} />
          <Button label={DATABASE_TEXT.retry} variant="text" onPress={retry} />
        </>
      )}
      <View className="flex-row flex-wrap gap-2">
        {categories.map((category) => {
          // "Lainnya" disimpan sebagai `undefined` agar memilihnya lagi tidak dianggap perubahan.
          const value = category.systemKey === 'other' ? undefined : category.id
          return (
            <Chip
              key={category.id}
              label={category.name}
              icon={getCategoryIcon(category)}
              isSelected={value === selectedId}
              onPress={() => onSelect(value)}
            />
          )
        })}
        <Chip
          label={CATEGORY_TEXT.manage}
          icon={PencilSimpleIcon}
          onPress={() => openCategories(type)}
        />
      </View>
    </View>
  )
}
