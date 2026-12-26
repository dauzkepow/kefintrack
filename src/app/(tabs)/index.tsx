/** Layar Beranda; isinya dikerjakan di task lain. */
import { Screen } from '@/components/screen'
import { MENU_TEXT } from '@/constants/texts'

/**
 * Menampilkan judul layar Beranda. Tanpa props.
 *
 * @returns layar kosong berjudul.
 */
export default function HomeScreen() {
  return <Screen title={MENU_TEXT.home} />
}
