/** Ringkasan periode Beranda (DESIGN L-04 urutan 3 sampai 7). */
import { useState } from 'react'
import { ScrollView, View } from 'react-native'

import { SegmentedControl } from '@/components/segmented-control'
import { HOME_TEXT } from '@/constants/texts'
import { FadeIn } from '@/features/beranda/fade-in'
import { PeriodNavigator } from '@/features/beranda/period-navigator'
import { PeriodTotals } from '@/features/beranda/period-totals'
import { SwipeArea } from '@/features/beranda/swipe-area'
import { usePeriodSelection } from '@/features/beranda/use-period-selection'
import type { CategoryType } from '@/lib/category-types'

/**
 * Menampilkan pilihan periode, baris geser, dan total periode terpilih. Tanpa props.
 *
 * @returns isi layar Beranda.
 */
export function PeriodSummary() {
  const { kind, range, label, selectKind, shift } = usePeriodSelection()
  const [attempt, setAttempt] = useState(0)
  // Disimpan di sini agar tidak kembali ke awal saat periode diganti.
  const [type, setType] = useState<CategoryType>('expense')

  return (
    <View className="flex-1 gap-4">
      <SegmentedControl options={HOME_TEXT.periods} selected={kind} onSelect={selectKind} />
      <PeriodNavigator label={label} onShift={shift} />
      <SwipeArea onShift={shift}>
        {/* Digulir agar tidak terpotong di layar pendek atau huruf yang diperbesar. */}
        <ScrollView contentContainerClassName="grow pb-4">
          <FadeIn key={`${kind}-${range.from}`}>
            {/* `key` memasang ulang, satu-satunya cara mengosongkan error `useCoalescedQuery`. */}
            <PeriodTotals
              key={attempt}
              range={range}
              type={type}
              onSelectType={setType}
              onRetry={() => setAttempt((previous) => previous + 1)}
            />
          </FadeIn>
        </ScrollView>
      </SwipeArea>
    </View>
  )
}
