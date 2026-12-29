/** Isi periode Beranda: kartu total, grafik, rincian, serta keadaan memuat, kosong, gagal. */
import { ArrowClockwiseIcon } from 'phosphor-react-native/src/icons/ArrowClockwise'
import { WarningCircleIcon } from 'phosphor-react-native/src/icons/WarningCircle'
import { View } from 'react-native'

import { AppText } from '@/components/app-text'
import { StateMessage } from '@/components/state-message'
import colors from '@/constants/colors'
import { DATABASE_TEXT, HOME_TEXT } from '@/constants/texts'
import { CategoryBreakdown } from '@/features/beranda/category-breakdown'
import { TotalCard } from '@/features/beranda/total-card'
import { TotalCardSkeleton } from '@/features/beranda/total-card-skeleton'
import { usePeriodReport } from '@/features/beranda/use-period-report'
import type { CategoryType } from '@/lib/category-types'
import type { Range } from '@/lib/range'

// Lewat `style`, karena `className` akan menimpa gaya token milik AppText.
const CENTERED_TEXT = { textAlign: 'center' } as const

/** Prop PeriodTotals: rentang, jenis rincian yang tampil, dan permintaan membaca ulang. */
type PeriodTotalsProps = {
  range: Range
  type: CategoryType
  onSelectType: (type: CategoryType) => void
  onRetry: () => void
}

/**
 * Menampilkan total dan rincian satu periode.
 *
 * @param props `range` periode; `type` jenis rincian dan `onSelectType` penggantinya;
 *   `onRetry` dipanggil saat "Coba lagi".
 * @returns pesan gagal (tanpa angka), kerangka, atau kartu total dengan grafik dan rincian;
 *   periode tanpa transaksi disertai "Belum ada transaksi".
 */
export function PeriodTotals({ range, type, onSelectType, onRetry }: PeriodTotalsProps) {
  const { report, isFailed } = usePeriodReport(range)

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
  if (!report) return <TotalCardSkeleton />
  const { totals, categories } = report
  // Pindah uang tanpa biaya tidak mengubah kedua total, tetapi periodenya tidak kosong.
  const isEmpty = totals.income === 0 && totals.expense === 0 && totals.transfer === 0

  return (
    <View className="gap-4">
      <TotalCard totals={totals} />
      <CategoryBreakdown
        type={type}
        onSelectType={onSelectType}
        rows={categories[type]}
        total={totals[type]}
      />
      {isEmpty && (
        <AppText tone="muted" style={CENTERED_TEXT}>
          {HOME_TEXT.empty}
        </AppText>
      )}
    </View>
  )
}
