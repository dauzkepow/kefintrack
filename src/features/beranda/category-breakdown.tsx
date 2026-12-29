/** Pilihan jenis, grafik bulat, dan rincian per kategori Beranda (DESIGN L-04 urutan 6-7). */
import { View } from 'react-native'

import { AppText } from '@/components/app-text'
import { SegmentedControl } from '@/components/segmented-control'
import { HOME_TEXT, TYPE_TEXT } from '@/constants/texts'
import { colorOfRank, toChartSlices, toOtherSlice } from '@/features/beranda/chart-slices'
import { DonutChart } from '@/features/beranda/donut-chart'
import { TABULAR_NUMBERS } from '@/features/transaksi/direction-looks'
import type { CategoryType } from '@/lib/category-types'
import { formatDirectedRupiah } from '@/lib/money'
import type { CategoryTotal } from '@/services/summary'

const TYPE_OPTIONS = [
  { value: 'expense', label: TYPE_TEXT.expense },
  { value: 'income', label: TYPE_TEXT.income },
] as const

/** Prop ColorDot: warna token irisan. */
type ColorDotProps = {
  color: string
}

/**
 * Menampilkan titik penghubung baris dengan irisan grafik.
 *
 * @param props `color` warna irisan.
 * @returns titik bulat.
 */
function ColorDot({ color }: ColorDotProps) {
  return <View className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
}

/** Prop CategoryRow: satu kategori, warnanya, dan jumlah yang sudah diformat. */
type CategoryRowProps = {
  name: string
  percent: number
  amount: string
  color: string
}

/**
 * Menampilkan titik warna, nama, persen, dan jumlah satu kategori.
 *
 * @param props `name`, `percent`, `amount`, dan `color` kategori.
 * @returns satu baris; dibaca pembaca layar sebagai satu kesatuan.
 */
function CategoryRow({ name, percent, amount, color }: CategoryRowProps) {
  return (
    <View testID="category-row" accessible className="min-h-16 flex-row items-center gap-3 py-2">
      <ColorDot color={color} />
      {/* Nama boleh turun baris agar tidak mendesak jumlah di layar sempit. */}
      <View className="flex-1">
        <AppText numberOfLines={2}>{name}</AppText>
        <AppText variant="caption" tone="muted">
          {`${percent}%`}
        </AppText>
      </View>
      <AppText variant="money" style={TABULAR_NUMBERS}>
        {amount}
      </AppText>
    </View>
  )
}

/** Prop CategoryBreakdown: jenis yang tampil beserta rincian dan totalnya. */
type CategoryBreakdownProps = {
  type: CategoryType
  onSelectType: (type: CategoryType) => void
  rows: CategoryTotal[]
  total: number
}

/**
 * Menampilkan grafik dan rincian satu jenis uang. Grafik menggabungkan kategori ke-7 dan
 * seterusnya menjadi "Kategori lain"; daftar tetap menampilkan semuanya.
 *
 * @param props `type` jenis tampil; `onSelectType` pindah jenis; `rows` rincian terbesar
 *   dulu; `total` total jenis itu.
 * @returns pilihan jenis, grafik, dan daftar (tanpa daftar bila `rows` kosong).
 */
export function CategoryBreakdown({ type, onSelectType, rows, total }: CategoryBreakdownProps) {
  const other = toOtherSlice(rows)

  return (
    <View className="gap-4">
      <SegmentedControl options={TYPE_OPTIONS} selected={type} onSelect={onSelectType} />
      <DonutChart
        slices={toChartSlices(rows)}
        label={TYPE_TEXT[type]}
        amount={formatDirectedRupiah(total, type)}
      />
      {other && (
        <View accessible className="flex-row items-center justify-center gap-2">
          <ColorDot color={other.color} />
          <AppText variant="caption" tone="muted">
            {`${HOME_TEXT.otherCategories} ${other.percent}%`}
          </AppText>
        </View>
      )}
      {rows.length > 0 && (
        // Kategori berjumlah sedikit, jadi tidak perlu daftar virtual di dalam ScrollView.
        <View className="rounded-2xl bg-surface px-4 py-2">
          {rows.map((row, rank) => (
            <CategoryRow
              key={row.categoryId}
              name={row.name}
              percent={row.percent}
              amount={formatDirectedRupiah(row.total, type)}
              color={colorOfRank(rank)}
            />
          ))}
        </View>
      )}
    </View>
  )
}
