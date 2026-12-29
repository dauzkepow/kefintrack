/** Daftar kategori satu jenis beserta keadaan memuat dan gagal (DESIGN L-09). */
import { ArrowClockwiseIcon } from 'phosphor-react-native/src/icons/ArrowClockwise'
import { WarningCircleIcon } from 'phosphor-react-native/src/icons/WarningCircle'
import { FlatList, View } from 'react-native'

import { StateMessage } from '@/components/state-message'
import colors from '@/constants/colors'
import { CATEGORY_TEXT, DATABASE_TEXT } from '@/constants/texts'
import { CategoryRow } from '@/features/kategori/category-row'
import { TransactionSkeleton } from '@/features/transaksi/transaction-skeleton'
import type { Category } from '@/services/categories'

/** Prop CategoryList: isi, keadaan baca, dan aksi. */
type CategoryListProps = {
  categories: Category[]
  isLoaded: boolean
  isFailed: boolean
  onRetry: () => void
  onRename: (category: Category) => void
  onDelete: (category: Category) => void
}

/**
 * Menampilkan kerangka, pesan gagal, atau daftar. Keadaan kosong tidak ada karena
 * "Lainnya" tidak bisa dihapus.
 *
 * @param props `categories`; `isLoaded`; `isFailed`; `onRetry` saat "Coba lagi";
 *   `onRename` dan `onDelete` aksi baris.
 * @returns isi layar.
 */
export function CategoryList({
  categories,
  isLoaded,
  isFailed,
  onRetry,
  onRename,
  onDelete,
}: CategoryListProps) {
  if (isFailed) {
    return (
      <View className="flex-1 px-4">
        <StateMessage
          icon={WarningCircleIcon}
          iconColor={colors.danger.DEFAULT}
          title={CATEGORY_TEXT.readFailed}
          actionLabel={DATABASE_TEXT.retry}
          actionIcon={ArrowClockwiseIcon}
          onAction={onRetry}
        />
      </View>
    )
  }
  if (!isLoaded) {
    return (
      <View className="flex-1 px-4">
        <TransactionSkeleton />
      </View>
    )
  }

  return (
    <FlatList
      className="flex-1"
      contentContainerClassName="gap-2 px-4 pb-4"
      data={categories}
      keyExtractor={(category) => String(category.id)}
      renderItem={({ item }) => (
        <CategoryRow category={item} onRename={onRename} onDelete={onDelete} />
      )}
    />
  )
}
