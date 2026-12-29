/** Satu baris daftar transaksi (DESIGN L-05). */
import { ArrowsLeftRightIcon } from 'phosphor-react-native/src/icons/ArrowsLeftRight'
import { createElement } from 'react'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/app-text'
import colors from '@/constants/colors'
import { ICON_SIZE } from '@/constants/layout'
import { getCategoryIcon } from '@/features/transaksi/category-icons'
import { describeTransaction } from '@/features/transaksi/describe-transaction'
import { DIRECTION_LOOKS, TABULAR_NUMBERS } from '@/features/transaksi/direction-looks'
import type { TransactionWithCategory } from '@/services/transactions'

/** Prop TransactionRow: transaksi yang ditampilkan dan posisinya di kartu hari. */
type TransactionRowProps = {
  transaction: TransactionWithCategory
  isFirst: boolean
  isLast: boolean
  onPress: () => void
}

/**
 * Memilih ikon kotak di kiri baris.
 *
 * @param transaction transaksi beserta kategorinya.
 * @returns ikon pindah uang, atau ikon kategori.
 */
function getRowIcon(transaction: TransactionWithCategory) {
  const { categoryName, categorySystemKey, categoryIconKey } = transaction
  if (categoryName === null) return ArrowsLeftRightIcon
  return getCategoryIcon({ systemKey: categorySystemKey, iconKey: categoryIconKey })
}

/**
 * Menampilkan ikon, judul dan rincian, lalu jumlah rata kanan. Baris sehari tersambung
 * menjadi satu kartu, jadi hanya ujungnya yang bersudut.
 *
 * @param props `transaction` isi baris; `isFirst` dan `isLast` posisi di kartu hari;
 *   `onPress` saat baris diketuk.
 * @returns baris setinggi minimal 64.
 */
export function TransactionRow({ transaction, isFirst, isLast, onPress }: TransactionRowProps) {
  const { title, detail, amount } = describeTransaction(transaction)
  const { tone, arrow: Arrow, color } = DIRECTION_LOOKS[transaction.type]

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`min-h-16 flex-row items-center gap-3 bg-surface px-4 py-2 active:bg-surface-muted ${isFirst ? 'rounded-t-2xl' : ''} ${isLast ? 'rounded-b-2xl' : ''}`}
    >
      <View className="h-10 w-10 items-center justify-center rounded-lg bg-primary-soft">
        {/* `createElement` karena ikonnya dipilih dari data, bukan komponen baru saat render. */}
        {createElement(getRowIcon(transaction), {
          size: ICON_SIZE.inline,
          color: colors.primary.pressed,
        })}
      </View>
      <View className="flex-1">
        <AppText variant="button" numberOfLines={1}>
          {title}
        </AppText>
        {/* Tanpa batas baris agar biaya tidak terpotong di layar sempit. */}
        <AppText variant="caption" tone="muted">
          {detail}
        </AppText>
      </View>
      <View className="shrink flex-row items-center gap-1">
        {Arrow && <Arrow size={ICON_SIZE.inline} color={color} />}
        {/* Angka panjang mengecil, tidak dipotong (DESIGN 2.2). */}
        <AppText
          variant="money"
          tone={tone}
          numberOfLines={1}
          adjustsFontSizeToFit
          style={TABULAR_NUMBERS}
        >
          {amount}
        </AppText>
      </View>
    </Pressable>
  )
}
