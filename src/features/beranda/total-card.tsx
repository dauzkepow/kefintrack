/** Kartu total bergradasi Beranda (DESIGN L-04 urutan 5). */
import type { Icon } from 'phosphor-react-native'
import { View } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'

import { AppText } from '@/components/app-text'
import colors from '@/constants/colors'
import { ICON_SIZE } from '@/constants/layout'
import { TYPE_TEXT } from '@/constants/texts'
import { DIRECTION_LOOKS, TABULAR_NUMBERS } from '@/features/transaksi/direction-looks'
import { formatRupiah, formatSignedRupiah } from '@/lib/money'
import type { Totals } from '@/services/summary'

const GRADIENT_ID = 'total-card-gradient'

/** Prop TotalRow: arah uang dan jumlahnya. */
type TotalRowProps = {
  type: 'income' | 'expense'
  amount: number
}

/**
 * Menampilkan satu total dengan ikon panah. Arah ditandai label, panah, dan tanda; warna
 * hijau dan merah tidak dipakai karena tidak terbaca di atas biru.
 *
 * @param props `type` pemasukan atau pengeluaran; `amount` rupiah. Nol ditulis `Rp0` tanpa
 *   tanda (F-02.4).
 * @returns satu baris kartu; dibaca pembaca layar sebagai satu kesatuan.
 */
function TotalRow({ type, amount }: TotalRowProps) {
  const Arrow: Icon = DIRECTION_LOOKS[type].arrow
  const text = amount === 0 ? formatRupiah(amount) : formatSignedRupiah(amount, type)

  return (
    <View accessible className="py-3">
      <View className="flex-row items-center gap-2">
        <Arrow size={ICON_SIZE.inline} color={colors.surface.DEFAULT} />
        <AppText variant="caption" tone="onPrimary">
          {TYPE_TEXT[type]}
        </AppText>
      </View>
      {/* Angka panjang mengecil, tidak dipotong (DESIGN 2.2). */}
      <AppText
        variant="amount"
        tone="onPrimary"
        numberOfLines={1}
        adjustsFontSizeToFit
        style={TABULAR_NUMBERS}
      >
        {text}
      </AppText>
    </View>
  )
}

/**
 * Menggambar latar gradasi kartu dengan `react-native-svg`, memenuhi induknya. Tanpa props.
 *
 * @returns gambar latar yang tidak menangkap sentuhan.
 */
function CardGradient() {
  return (
    <View className="absolute inset-0" pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={GRADIENT_ID} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors.hero.from} />
            <Stop offset="1" stopColor={colors.hero.to} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${GRADIENT_ID})`} />
      </Svg>
    </View>
  )
}

/** Prop TotalCard: total periode yang tampil. */
type TotalCardProps = {
  totals: Totals
}

/**
 * Menampilkan Pemasukan dan Pengeluaran sama besar, dipisah garis tipis.
 *
 * @param props `totals` total periode; `transfer` tidak ditampilkan (F-02).
 * @returns kartu bergradasi.
 */
export function TotalCard({ totals }: TotalCardProps) {
  return (
    <View testID="total-card" className="overflow-hidden rounded-3xl bg-primary-pressed px-4 py-1">
      <CardGradient />
      <TotalRow type="income" amount={totals.income} />
      <View className="h-px bg-primary-soft opacity-40" />
      <TotalRow type="expense" amount={totals.expense} />
    </View>
  )
}
