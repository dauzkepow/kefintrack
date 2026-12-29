/** Jumlah besar, jenis, dan baris isian di layar detail (DESIGN L-08). */
import { View } from 'react-native'

import { AppText } from '@/components/app-text'
import { ICON_SIZE } from '@/constants/layout'
import { TYPE_TEXT } from '@/constants/texts'
import { describeDetail } from '@/features/transaksi/describe-detail'
import { DIRECTION_LOOKS, TABULAR_NUMBERS } from '@/features/transaksi/direction-looks'
import { useNow } from '@/features/transaksi/use-now'
import { formatSignedRupiah } from '@/lib/money'
import type { TransactionWithCategory } from '@/services/transactions'

/** Prop TransactionSummary: transaksi yang ditampilkan. */
type TransactionSummaryProps = {
  transaction: TransactionWithCategory
}

/**
 * Menampilkan jumlah (termasuk biaya), jenis, lalu isian yang terisi. Label di atas isinya
 * agar teks panjang tetap terbaca di layar sempit.
 *
 * @param props `transaction` isi layar.
 * @returns dua kartu.
 */
export function TransactionSummary({ transaction }: TransactionSummaryProps) {
  const now = useNow()
  const { type, amount, fee } = transaction
  const { tone, arrow: Arrow, color } = DIRECTION_LOOKS[type]

  return (
    <>
      <View accessible className="items-center gap-1 rounded-2xl bg-surface p-4">
        <View className="flex-row items-center gap-2">
          {Arrow && <Arrow size={ICON_SIZE.button} color={color} />}
          <View className="shrink">
            {/* Angka panjang mengecil, tidak dipotong (DESIGN 2.2). */}
            <AppText
              variant="amount"
              tone={tone}
              numberOfLines={1}
              adjustsFontSizeToFit
              style={TABULAR_NUMBERS}
            >
              {formatSignedRupiah(amount + fee, type)}
            </AppText>
          </View>
        </View>
        <AppText tone="muted">{TYPE_TEXT[type]}</AppText>
      </View>
      <View className="gap-4 rounded-2xl bg-surface p-4">
        {describeDetail(transaction, now).map((row) => (
          <View key={row.label} accessible>
            <AppText variant="caption" tone="muted">
              {row.label}
            </AppText>
            <AppText>{row.value}</AppText>
          </View>
        ))}
      </View>
    </>
  )
}
