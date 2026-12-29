/** Memuat transaksi lama lalu membuka form ubah. */
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { ScreenHeader } from '@/components/screen-header'
import { FORM_TEXT } from '@/constants/texts'
import { TransactionForm } from '@/features/transaksi/transaction-form'
import { TransactionSkeleton } from '@/features/transaksi/transaction-skeleton'
import { TransactionUnavailable } from '@/features/transaksi/transaction-unavailable'
import { leaveScreen } from '@/features/transaksi/use-form-navigation'
import { useStoredTransaction } from '@/features/transaksi/use-stored-transaction'

/** Prop EditTransactionForm: id transaksi. */
type EditTransactionFormProps = {
  id: number
}

/**
 * Menampilkan form berisi data lama, atau keadaan memuat dan gagal.
 *
 * @param props `id` transaksi yang diubah.
 * @returns layar form ubah.
 */
export function EditTransactionForm({ id }: EditTransactionFormProps) {
  const insets = useSafeAreaInsets()
  const stored = useStoredTransaction(id)

  if (stored === null) return <TransactionUnavailable />
  if (stored) return <TransactionForm transaction={stored} />

  return (
    <View className="flex-1 bg-bg px-4" style={{ paddingTop: insets.top }}>
      <ScreenHeader title={FORM_TEXT.editTitle} backLabel={FORM_TEXT.back} onBack={leaveScreen} />
      <TransactionSkeleton />
    </View>
  )
}
