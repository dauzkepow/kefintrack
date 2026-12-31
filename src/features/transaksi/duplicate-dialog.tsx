/** Peringatan "Mungkin sudah tercatat" sebelum menyimpan (PRD F-04.7). */
import { ConfirmDialog } from '@/components/confirm-dialog'
import { FORM_TEXT, TYPE_TEXT } from '@/constants/texts'
import { formatRupiah } from '@/lib/money'
import type { TransactionInput } from '@/lib/transaction-types'

/** Prop DuplicateDialog: transaksi yang tampak ganda dan jawabannya. */
type DuplicateDialogProps = {
  duplicate: TransactionInput | null
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Menanyakan apakah transaksi yang jumlah dan tanggalnya sudah ada tetap disimpan.
 *
 * @param props `duplicate` input yang ditahan, `null` berarti dialog tertutup; `onConfirm`
 *   "Tetap simpan"; `onCancel` "Batal".
 * @returns modal.
 */
export function DuplicateDialog({ duplicate, onConfirm, onCancel }: DuplicateDialogProps) {
  return (
    <ConfirmDialog
      isVisible={duplicate !== null}
      title={FORM_TEXT.duplicateTitle}
      message={
        duplicate
          ? FORM_TEXT.duplicateMessage(
              TYPE_TEXT[duplicate.type].toLowerCase(),
              formatRupiah(duplicate.amount),
            )
          : undefined
      }
      // Menyimpan bukan aksi merusak, jadi tombolnya tidak merah.
      confirmVariant="primary"
      confirmLabel={FORM_TEXT.saveAnyway}
      safeLabel={FORM_TEXT.cancelSave}
      onConfirm={onConfirm}
      onSafe={onCancel}
    />
  )
}
