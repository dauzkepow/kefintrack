/** Layar Beranda (L-04); isinya di features/beranda. */
import { Screen } from '@/components/screen'
import { GreetingHeader } from '@/features/beranda/greeting-header'
import { PeriodSummary } from '@/features/beranda/period-summary'

/**
 * Menampilkan sapaan dan ringkasan periode. Tanpa props.
 *
 * @returns layar Beranda.
 */
export default function HomeScreen() {
  return (
    <Screen header={<GreetingHeader />}>
      <PeriodSummary />
    </Screen>
  )
}
