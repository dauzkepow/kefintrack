/** Rute detail transaksi (L-08); isinya di features/transaksi. */
import { useLocalSearchParams } from 'expo-router'

import { parseTransactionId } from '@/features/transaksi/open-transaction'
import { TransactionDetail } from '@/features/transaksi/transaction-detail'

/**
 * Menampilkan detail transaksi sesuai `id` di alamat. Tanpa props.
 *
 * @returns layar detail.
 */
export default function TransactionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <TransactionDetail id={parseTransactionId(id)} />
}
