/** Layar form tambah transaksi (DESIGN L-07). */
import { ArrowLeftIcon } from 'phosphor-react-native/src/icons/ArrowLeft'
import { useEffect, useRef } from 'react'
import { KeyboardAvoidingView, Pressable, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText } from '@/components/app-text'
import { Button } from '@/components/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { FieldError } from '@/components/field-error'
import colors from '@/constants/colors'
import { ICON_SIZE } from '@/constants/layout'
import { FIELD_ERROR_TEXT, FORM_TEXT } from '@/constants/texts'
import { TransactionFields } from '@/features/transaksi/transaction-fields'
import {
  leaveForm,
  useAmountFocus,
  useDiscardGuard,
} from '@/features/transaksi/use-form-navigation'
import { useTransactionForm } from '@/features/transaksi/use-transaction-form'
import type { ErrorCode } from '@/lib/errors'

/** Jarak tombol Simpan dari garis gestur. */
const FOOTER_GAP = 16

/** Prop SaveFooter: error, status simpan, dan aksi simpan. */
type SaveFooterProps = {
  errorCode: ErrorCode | null
  isSaving: boolean
  onSave: () => void
}

/** Kepala layar: tombol kembali dan judul. Tanpa props. */
function FormHeader() {
  return (
    <View className="flex-row items-center gap-1 px-1 py-2">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={FORM_TEXT.back}
        onPress={leaveForm}
        className="h-12 w-12 items-center justify-center rounded-full active:bg-surface-muted"
      >
        <ArrowLeftIcon size={ICON_SIZE.button} color={colors.text.DEFAULT} />
      </Pressable>
      <View className="flex-1">
        <AppText variant="title" accessibilityRole="header">
          {FORM_TEXT.addTitle}
        </AppText>
      </View>
    </View>
  )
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
 * Menampilkan form tambah transaksi. Tanpa props.
 *
 * @returns layar form beserta dialog "Buang isian?". Efek samping: menyimpan transaksi dan
 *   menutup layar.
 */
export function TransactionForm() {
  const insets = useSafeAreaInsets()
  const { values, update, errorCode, isDirty, isSaving, isSaved, save } = useTransactionForm()
  const amountRef = useAmountFocus()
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
        <FormHeader />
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
