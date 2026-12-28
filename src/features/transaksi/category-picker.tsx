/** Pilihan kategori di form transaksi (DESIGN L-07). */
import { View } from 'react-native'

import { AppText } from '@/components/app-text'
import { Button } from '@/components/button'
import { Chip } from '@/components/chip'
import { FieldError } from '@/components/field-error'
import { DATABASE_TEXT, FORM_TEXT } from '@/constants/texts'
import { getCategoryIcon } from '@/features/transaksi/category-icons'
import { useCategories } from '@/features/transaksi/use-categories'
import type { CategoryType } from '@/lib/category-types'

/** Prop CategoryPicker: jenis, pilihan sekarang, dan aksi pilih. */
type CategoryPickerProps = {
  type: CategoryType
  selectedId?: number
  onSelect: (categoryId?: number) => void
}

/**
 * Menampilkan chip kategori yang turun baris. "Lainnya" terpilih bila `selectedId` kosong.
 * Saat gagal dibaca, transaksi tetap bisa disimpan sebagai "Lainnya".
 *
 * @param props `type` jenis kategori; `selectedId` pilihan; `onSelect` dipanggil dengan id,
 *   atau `undefined` untuk "Lainnya".
 * @returns label dan chip, atau pesan gagal dengan "Coba lagi".
 */
export function CategoryPicker({ type, selectedId, onSelect }: CategoryPickerProps) {
  const { categories, isFailed, retry } = useCategories(type)

  return (
    <View className="gap-1">
      <AppText variant="caption" tone="muted">
        {FORM_TEXT.category}
      </AppText>
      {isFailed && (
        <>
          <FieldError message={FORM_TEXT.categoryReadFailed} />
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
      </View>
    </View>
  )
}
