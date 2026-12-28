/** Layar form tambah dan ubah transaksi (DESIGN L-07). */
import { useEffect, useRef } from 'react'
import { KeyboardAvoidingView, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button } from '@/components/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { FieldError } from '@/components/field-error'
import { ScreenHeader } from '@/components/screen-header'
import { FOOTER_GAP } from '@/constants/layout'
import { FIELD_ERROR_TEXT, FORM_TEXT } from '@/constants/texts'
import { TransactionFields } from '@/features/transaksi/transaction-fields'
import {
  leaveScreen,
  useAmountFocus,
  useDiscardGuard,
} from '@/features/transaksi/use-form-navigation'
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

/**
 * Menampilkan form transaksi.
 *
 * @param props `transaction` yang diubah; kosong berarti menambah.
 * @returns layar form beserta dialog "Buang isian?". Efek samping: menyimpan transaksi dan
 *   menutup layar.
 */
export function TransactionForm({ transaction }: { transaction?: TransactionWithCategory }) {
  const insets = useSafeAreaInsets()
  const { values, update, errorCode, isDirty, isSaving, isSaved, save } =
    useTransactionForm(transaction)
  const amountRef = useAmountFocus(!transaction)
  const { isConfirming, discard, keepEditing } = useDiscardGuard(isDirty, isSaved)
  const scrollRef = useRef<ScrollView>(null)

  // Nominal ada di paling atas; di layar kecil pesannya bisa berada di luar pandangan.
  useEffect(() => {
    if (errorCode === 'AMOUNT_REQUIRED') scrollRef.current?.scrollTo({ y: 0 })
  }, [errorCode])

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
          <TransactionFields
            values={values}
            update={update}
            errorCode={errorCode}
            amountRef={amountRef}
          />
        </ScrollView>
        <SaveFooter errorCode={errorCode} isSaving={isSaving} onSave={save} />
      </KeyboardAvoidingView>
      <ConfirmDialog
        isVisible={isConfirming}
        title={FORM_TEXT.discardTitle}
        dangerLabel={FORM_TEXT.discard}
        safeLabel={FORM_TEXT.keepEditing}
        onDanger={discard}
        onSafe={keepEditing}
      />
    </View>
  )
}
