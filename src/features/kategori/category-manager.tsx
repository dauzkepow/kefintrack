/** Layar kelola kategori (DESIGN L-09). */
import { PlusIcon } from 'phosphor-react-native/src/icons/Plus'
import { useState } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button } from '@/components/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { FieldError } from '@/components/field-error'
import { ScreenHeader } from '@/components/screen-header'
import { SegmentedControl } from '@/components/segmented-control'
import { FOOTER_GAP } from '@/constants/layout'
import { CATEGORY_TEXT, FORM_TEXT, TYPE_TEXT } from '@/constants/texts'
import { CategoryList } from '@/features/kategori/category-list'
import { CategoryNameDialog } from '@/features/kategori/category-name-dialog'
import { useCategories } from '@/features/kategori/use-categories'
import { useCategoryEditor } from '@/features/kategori/use-category-editor'
import { useCategoryRemoval } from '@/features/kategori/use-category-removal'
import { leaveScreen } from '@/features/transaksi/use-form-navigation'
import type { CategoryType } from '@/lib/category-types'

// Pengeluaran lebih dulu karena paling sering dipakai, sama dengan form transaksi.
const TYPE_OPTIONS = (['expense', 'income'] as const).map((value) => ({
  value,
  label: TYPE_TEXT[value],
}))

/** Prop CategoryManager: jenis yang tampil pertama. */
type CategoryManagerProps = {
  initialType: CategoryType
}

/**
 * Menampilkan pilihan jenis, daftar kategori, dan "Tambah kategori" di bawah.
 *
 * @param props `initialType` jenis saat layar dibuka.
 * @returns layar beserta modal nama dan konfirmasi hapus. Efek samping: menambah, mengganti
 *   nama, dan menghapus kategori.
 */
export function CategoryManager({ initialType }: CategoryManagerProps) {
  const insets = useSafeAreaInsets()
  const [type, setType] = useState(initialType)
  const { categories, isLoaded, isFailed, retry } = useCategories(type)
  const editor = useCategoryEditor(type)
  const removal = useCategoryRemoval()

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <ScreenHeader title={CATEGORY_TEXT.title} backLabel={FORM_TEXT.back} onBack={leaveScreen} />
      <View className="px-4 pb-4">
        <SegmentedControl options={TYPE_OPTIONS} selected={type} onSelect={setType} />
      </View>
      <CategoryList
        categories={categories}
        isLoaded={isLoaded}
        isFailed={isFailed}
        onRetry={retry}
        onRename={editor.openRename}
        onDelete={removal.ask}
      />
      {!isFailed && (
        <View className="gap-2 px-4 pt-2" style={{ paddingBottom: insets.bottom + FOOTER_GAP }}>
          <FieldError message={removal.hasFailed ? CATEGORY_TEXT.deleteFailed : undefined} />
          <Button label={CATEGORY_TEXT.add} icon={PlusIcon} onPress={editor.openNew} />
        </View>
      )}
      {editor.draft && (
        <CategoryNameDialog
          title={editor.draft.category ? CATEGORY_TEXT.editTitle : CATEGORY_TEXT.add}
          name={editor.draft.name}
          errorCode={editor.errorCode}
          onChangeName={editor.changeName}
          onSave={editor.save}
          onCancel={editor.close}
        />
      )}
      <ConfirmDialog
        isVisible={removal.pending !== null}
        title={CATEGORY_TEXT.deleteTitle(removal.pending?.name ?? '')}
        message={CATEGORY_TEXT.deleteMessage}
        confirmLabel={CATEGORY_TEXT.delete}
        safeLabel={CATEGORY_TEXT.cancel}
        onConfirm={removal.remove}
        onSafe={removal.cancel}
      />
    </View>
  )
}
