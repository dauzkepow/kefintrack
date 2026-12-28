/** Satu baris daftar transaksi (DESIGN L-05). */
import { ArrowDownIcon } from 'phosphor-react-native/src/icons/ArrowDown'
import { ArrowsLeftRightIcon } from 'phosphor-react-native/src/icons/ArrowsLeftRight'
import { ArrowUpIcon } from 'phosphor-react-native/src/icons/ArrowUp'
import { createElement } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/app-text'
import colors from '@/constants/colors'
import { ICON_SIZE } from '@/constants/layout'
import { getCategoryIcon } from '@/features/transaksi/category-icons'
import { describeTransaction } from '@/features/transaksi/describe-transaction'
import type { TransactionWithCategory } from '@/services/transactions'

// Arah uang ditandai tanda, panah, dan warna sekaligus (DESIGN bagian 1).
const DIRECTION_LOOKS = {
  income: { tone: 'success', arrow: ArrowDownIcon, color: colors.success.DEFAULT },
  expense: { tone: 'danger', arrow: ArrowUpIcon, color: colors.danger.DEFAULT },
  transfer: { tone: 'muted', arrow: null, color: undefined },
} as const

const TABULAR_NUMBERS = { fontVariant: ['tabular-nums' as const] }

/** Prop TransactionRow: transaksi yang ditampilkan dan posisinya di kartu hari. */
type TransactionRowProps = {
  transaction: TransactionWithCategory
  isFirst: boolean
  isLast: boolean
}

/**
 * Memilih ikon kotak di kiri baris.
 *
 * @param transaction transaksi beserta kategorinya.
 * @returns ikon pindah uang, atau ikon kategori.
 */
function getRowIcon({ categoryName, categorySystemKey }: TransactionWithCategory) {
  if (categoryName === null) return ArrowsLeftRightIcon
  return getCategoryIcon({ name: categoryName, systemKey: categorySystemKey })
}

/**
 * Menampilkan ikon, judul dan rincian, lalu jumlah rata kanan. Baris sehari tersambung
 * menjadi satu kartu, jadi hanya ujungnya yang bersudut.
 *
 * @param props `transaction` isi baris; `isFirst` dan `isLast` posisi di kartu hari.
 * @returns baris setinggi minimal 64.
 */
export function TransactionRow({ transaction, isFirst, isLast }: TransactionRowProps) {
  const { title, detail, amount } = describeTransaction(transaction)
  const { tone, arrow: Arrow, color } = DIRECTION_LOOKS[transaction.type]

  return (
    <View
      accessible
      className={`min-h-16 flex-row items-center gap-3 bg-surface px-4 py-2 ${isFirst ? 'rounded-t-2xl' : ''} ${isLast ? 'rounded-b-2xl' : ''}`}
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
    </View>
  )
}
