/** Layar detail transaksi dengan "Ubah" dan "Hapus" (DESIGN L-08). */
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button } from '@/components/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { FieldError } from '@/components/field-error'
import { ScreenHeader } from '@/components/screen-header'
import { FOOTER_GAP } from '@/constants/layout'
import { DETAIL_TEXT, FORM_TEXT } from '@/constants/texts'
import { openTransactionEditor } from '@/features/transaksi/open-transaction'
import { TransactionPhoto } from '@/features/transaksi/transaction-photo'
import { TransactionSkeleton } from '@/features/transaksi/transaction-skeleton'
import { TransactionSummary } from '@/features/transaksi/transaction-summary'
import { TransactionUnavailable } from '@/features/transaksi/transaction-unavailable'
import { useDeleteTransaction } from '@/features/transaksi/use-delete-transaction'
import { leaveScreen } from '@/features/transaksi/use-form-navigation'
import { useTransactionDetail } from '@/features/transaksi/use-transaction-detail'
import type { TransactionWithCategory } from '@/services/transactions'

/** Prop TransactionDetail: id transaksi. */
type TransactionDetailProps = {
  id: number
}

/** Prop DetailActions: transaksi yang bisa diubah atau dihapus. */
type DetailActionsProps = {
  transaction: TransactionWithCategory
  deletion: ReturnType<typeof useDeleteTransaction>
}

/**
 * Tombol di bawah layar beserta dialog konfirmasi hapus.
 *
 * @param props `transaction`; `deletion` keadaan hapus.
 * @returns bagian bawah layar. Efek samping: membuka form ubah atau menghapus.
 */
function DetailActions({ transaction, deletion }: DetailActionsProps) {
  const insets = useSafeAreaInsets()

  return (
    <View className="gap-2 px-4 pt-2" style={{ paddingBottom: insets.bottom + FOOTER_GAP }}>
      <FieldError message={deletion.hasFailed ? DETAIL_TEXT.deleteFailed : undefined} />
      <Button label={DETAIL_TEXT.edit} onPress={() => openTransactionEditor(transaction.id)} />
      <Button label={DETAIL_TEXT.delete} variant="dangerText" onPress={deletion.ask} />
      <ConfirmDialog
        isVisible={deletion.isConfirming}
        title={DETAIL_TEXT.deleteTitle}
        // Hanya disebut bila memang ada fotonya, agar tidak membingungkan.
        message={transaction.photoFile ? DETAIL_TEXT.deletePhotoNotice : undefined}
        confirmLabel={DETAIL_TEXT.delete}
        safeLabel={DETAIL_TEXT.cancel}
        onConfirm={deletion.remove}
        onSafe={deletion.cancel}
      />
    </View>
  )
}

/**
 * Menampilkan kerangka, gagal, atau isi detail.
 *
 * @param props `id` transaksi.
 * @returns layar detail; saat gagal hanya "Kembali" (DESIGN bagian 6).
 */
export function TransactionDetail({ id }: TransactionDetailProps) {
  const insets = useSafeAreaInsets()
  const { transaction, isLoaded, isFailed } = useTransactionDetail(id)
  const deletion = useDeleteTransaction(id)
  // Baris hilang sesaat sebelum layar tertutup; salinan ini mencegah layar gagal berkedip.
  const [lastSeen, setLastSeen] = useState(transaction)
  if (transaction && transaction !== lastSeen) setLastSeen(transaction)
  const shown = deletion.isDeleting ? lastSeen : transaction

  if (isFailed || (isLoaded && !shown)) return <TransactionUnavailable />

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <ScreenHeader title={DETAIL_TEXT.title} backLabel={FORM_TEXT.back} onBack={leaveScreen} />
      <ScrollView className="flex-1" contentContainerClassName="gap-4 px-4 pb-4">
        {shown ? <TransactionSummary transaction={shown} /> : <TransactionSkeleton />}
        {shown?.photoFile && <TransactionPhoto key={shown.photoFile} photoFile={shown.photoFile} />}
      </ScrollView>
      {shown && <DetailActions transaction={shown} deletion={deletion} />}
    </View>
  )
}
