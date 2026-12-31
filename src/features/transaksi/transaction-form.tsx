/** Layar form tambah dan ubah transaksi (DESIGN L-07). */
import { KeyboardAvoidingView, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button } from '@/components/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { FieldError } from '@/components/field-error'
import { ScreenHeader } from '@/components/screen-header'
import { FOOTER_GAP } from '@/constants/layout'
import { FIELD_ERROR_TEXT, FORM_TEXT } from '@/constants/texts'
import { ScanSummary, type ScanResult } from '@/features/scan/scan-summary'
import { DuplicateDialog } from '@/features/transaksi/duplicate-dialog'
import { TransactionFields } from '@/features/transaksi/transaction-fields'
import {
  leaveScreen,
  useAmountFocus,
  useDiscardGuard,
  type AmountFocusTime,
} from '@/features/transaksi/use-form-navigation'
import { useRevealError } from '@/features/transaksi/use-reveal-error'
import { useTransactionForm } from '@/features/transaksi/use-transaction-form'
import type { ErrorCode } from '@/lib/errors'
import type { TransactionWithCategory } from '@/services/transactions'

/** Prop SaveFooter: error, status simpan, dan aksi simpan. */
type SaveFooterProps = {
  errorCode: ErrorCode | null
  isSaving: boolean
  onSave: () => void
}

/**
 * Tombol "Simpan" yang menempel di bawah. Error yang tidak punya isian sendiri (misalnya
 * gagal menulis database) ditampilkan di atasnya.
 *
 * @param props `errorCode` kesalahan terakhir; `isSaving`; `onSave`.
 * @returns bagian bawah form.
 */
function SaveFooter({ errorCode, isSaving, onSave }: SaveFooterProps) {
  const insets = useSafeAreaInsets()
  const isGeneralError = errorCode !== null && !FIELD_ERROR_TEXT[errorCode]

  return (
    <View className="gap-2 px-4 pt-2" style={{ paddingBottom: insets.bottom + FOOTER_GAP }}>
      <FieldError message={isGeneralError ? FORM_TEXT.saveFailed : undefined} />
      <Button
        label={isSaving ? FORM_TEXT.saving : FORM_TEXT.save}
        isLoading={isSaving}
        onPress={onSave}
      />
    </View>
  )
}

/** Prop TransactionForm: transaksi yang diubah, atau hasil scan untuk ditambahkan. */
type TransactionFormProps = {
  transaction?: TransactionWithCategory
  scan?: ScanResult
}

/**
 * Menentukan kapan keyboard nominal dibuka: tambah manual setelah pindah layar, hasil scan hanya
 * bila totalnya kosong (DESIGN L-07).
 *
 * @param props lihat `TransactionFormProps`.
 * @returns waktu fokus.
 */
function getAmountFocusTime({ transaction, scan }: TransactionFormProps): AmountFocusTime {
  if (transaction) return 'never'
  if (!scan) return 'transition'
  return scan.receipt.amount === null ? 'mount' : 'never'
}

/**
 * Menampilkan form transaksi.
 *
 * @param props `transaction` yang diubah; `scan` hasil scan nota; keduanya kosong berarti
 *   menambah manual.
 * @returns layar form beserta dialog "Buang isian?" dan "Mungkin sudah tercatat". Efek samping:
 *   menyimpan transaksi dan foto notanya, lalu menutup layar.
 */
export function TransactionForm({ transaction, scan }: TransactionFormProps) {
  const insets = useSafeAreaInsets()
  const form = useTransactionForm({ transaction, scan })
  const { values, update, errorCode, isDirty, isEdited, isSaving, isSaved, save } = form
  const { scrollRef, onDateLayout, revealError } = useRevealError()
  const amountRef = useAmountFocus(getAmountFocusTime({ transaction, scan }))
  const { isConfirming, discard, keepEditing } = useDiscardGuard(isDirty, isSaved)

  /** Menyimpan; bila ada isian yang ditolak, pesannya digulirkan ke layar. */
  const saveAndReveal = async () => revealError(await save())

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      {/* `padding` menjaga Simpan di atas keyboard, juga pada Android edge-to-edge. */}
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <ScreenHeader
          title={transaction ? FORM_TEXT.editTitle : FORM_TEXT.addTitle}
          backLabel={FORM_TEXT.back}
          onBack={leaveScreen}
        />
        <ScrollView
          ref={scrollRef}
          className="flex-1"
          contentContainerClassName="gap-4 px-4 pb-4"
          // Tanpa ini ketukan pertama pada chip hanya menutup keyboard.
          keyboardShouldPersistTaps="handled"
        >
          {scan && <ScanSummary {...scan} isEdited={isEdited} />}
          <TransactionFields
            values={values}
            update={update}
            errorCode={errorCode}
            amountRef={amountRef}
            onDateLayout={onDateLayout}
          />
        </ScrollView>
        <SaveFooter errorCode={errorCode} isSaving={isSaving} onSave={saveAndReveal} />
      </KeyboardAvoidingView>
      <ConfirmDialog
        isVisible={isConfirming}
        title={FORM_TEXT.discardTitle}
        confirmLabel={FORM_TEXT.discard}
        safeLabel={FORM_TEXT.keepEditing}
        onConfirm={discard}
        onSafe={keepEditing}
      />
      <DuplicateDialog
        duplicate={form.duplicate}
        onConfirm={form.confirmDuplicate}
        onCancel={form.cancelDuplicate}
      />
    </View>
  )
}
