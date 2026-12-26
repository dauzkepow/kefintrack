/** Layar Pengaturan; isinya dikerjakan di task lain. */
import { Screen } from '@/components/screen'
import { MENU_TEXT } from '@/constants/texts'

/**
 * Menampilkan judul layar Pengaturan. Tanpa props.
 *
 * @returns layar kosong berjudul.
 */
export default function SettingsScreen() {
  return <Screen title={MENU_TEXT.settings} />
}
