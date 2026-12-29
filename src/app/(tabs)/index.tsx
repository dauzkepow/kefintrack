/** Layar Beranda (L-04); isinya di features/beranda. */
import { Screen } from '@/components/screen'
import { MENU_TEXT } from '@/constants/texts'
import { PeriodSummary } from '@/features/beranda/period-summary'

/**
 * Menampilkan judul dan ringkasan periode. Tanpa props.
 *
 * @returns layar Beranda.
 */
export default function HomeScreen() {
  return (
    <Screen title={MENU_TEXT.home}>
      <PeriodSummary />
    </Screen>
  )
}
