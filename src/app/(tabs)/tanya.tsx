/** Layar Tanya; isinya dikerjakan di task lain. */
import { Screen } from '@/components/screen'
import { MENU_TEXT } from '@/constants/texts'

/**
 * Menampilkan judul layar Tanya. Tanpa props.
 *
 * @returns layar kosong berjudul.
 */
export default function AskScreen() {
  return <Screen title={MENU_TEXT.ask} />
}
