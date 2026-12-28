/** Keadaan transaksi tidak bisa dibuka: gagal dibaca atau sudah dihapus. */
import { ArrowLeftIcon } from 'phosphor-react-native/src/icons/ArrowLeft'

import { ErrorState } from '@/components/error-state'
import { DETAIL_TEXT, FORM_TEXT } from '@/constants/texts'
import { leaveScreen } from '@/features/transaksi/use-form-navigation'

/**
 * Menampilkan "Transaksi tidak bisa dibuka" dengan tombol "Kembali". Tanpa props.
 *
 * @returns layar gagal.
 */
export function TransactionUnavailable() {
  return (
    <ErrorState
      title={DETAIL_TEXT.openFailed}
      actionLabel={FORM_TEXT.back}
      actionIcon={ArrowLeftIcon}
      onAction={leaveScreen}
    />
  )
}
