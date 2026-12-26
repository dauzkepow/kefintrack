/** Layar Transaksi; isinya dikerjakan di task lain. */
import { Screen } from '@/components/screen'
import { MENU_TEXT } from '@/constants/texts'

/**
 * Menampilkan judul layar Transaksi. Tanpa props.
 *
 * @returns layar kosong berjudul.
 */
export default function TransactionsScreen() {
  return <Screen title={MENU_TEXT.transactions} />
}
