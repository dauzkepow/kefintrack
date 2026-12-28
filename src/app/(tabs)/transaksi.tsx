/** Layar Transaksi (L-05); isinya di features/transaksi. */
import { Screen } from '@/components/screen'
import { MENU_TEXT } from '@/constants/texts'
import { TransactionList } from '@/features/transaksi/transaction-list'

/**
 * Menampilkan judul dan daftar transaksi. Tanpa props.
 *
 * @returns layar Transaksi.
 */
export default function TransactionsScreen() {
  return (
    <Screen title={MENU_TEXT.transactions}>
      <TransactionList />
    </Screen>
  )
}
