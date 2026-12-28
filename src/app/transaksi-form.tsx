/** Rute form tambah dan ubah transaksi; isinya di features/transaksi. */
import { useLocalSearchParams } from 'expo-router'

import { EditTransactionForm } from '@/features/transaksi/edit-transaction-form'
import { parseTransactionId } from '@/features/transaksi/open-transaction'
import { TransactionForm } from '@/features/transaksi/transaction-form'

/**
 * Menampilkan form tambah, atau form ubah bila alamatnya membawa `id`. Tanpa props.
 *
 * @returns layar form.
 */
export default function TransactionFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  if (id === undefined) return <TransactionForm />
  return <EditTransactionForm id={parseTransactionId(id)} />
}
