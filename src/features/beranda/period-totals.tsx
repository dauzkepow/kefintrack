/** Isi periode Beranda: kartu total beserta keadaan memuat, kosong, dan gagal. */
import { ArrowClockwiseIcon } from 'phosphor-react-native/src/icons/ArrowClockwise'
import { WarningCircleIcon } from 'phosphor-react-native/src/icons/WarningCircle'
import { View } from 'react-native'

import { AppText } from '@/components/app-text'
import { StateMessage } from '@/components/state-message'
import colors from '@/constants/colors'
import { DATABASE_TEXT, HOME_TEXT } from '@/constants/texts'
import { TotalCard } from '@/features/beranda/total-card'
import { TotalCardSkeleton } from '@/features/beranda/total-card-skeleton'
import { useTotals } from '@/features/beranda/use-totals'
import type { Range } from '@/lib/range'

// Lewat `style`, karena `className` akan menimpa gaya token milik AppText.
const CENTERED_TEXT = { textAlign: 'center' } as const

/** Prop PeriodTotals: rentang yang tampil dan permintaan membaca ulang. */
type PeriodTotalsProps = {
  range: Range
  onRetry: () => void
}

/**
 * Menampilkan total satu periode.
 *
 * @param props `range` periode; `onRetry` dipanggil saat "Coba lagi".
 * @returns pesan gagal (tanpa angka), kerangka, atau kartu total; kartu periode tanpa
 *   transaksi disertai "Belum ada transaksi".
 */
export function PeriodTotals({ range, onRetry }: PeriodTotalsProps) {
  const { totals, isFailed } = useTotals(range)

  if (isFailed) {
    return (
      <StateMessage
        icon={WarningCircleIcon}
        iconColor={colors.danger.DEFAULT}
        title={DATABASE_TEXT.readFailed}
        actionLabel={DATABASE_TEXT.retry}
        actionIcon={ArrowClockwiseIcon}
        onAction={onRetry}
      />
    )
  }
  if (!totals) return <TotalCardSkeleton />
  // Pindah uang tanpa biaya tidak mengubah kedua total, tetapi periodenya tidak kosong.
  const isEmpty = totals.income === 0 && totals.expense === 0 && totals.transfer === 0

  return (
    <View className="gap-4">
      <TotalCard totals={totals} />
      {isEmpty && (
        <AppText tone="muted" style={CENTERED_TEXT}>
          {HOME_TEXT.empty}
        </AppText>
      )}
    </View>
  )
}
