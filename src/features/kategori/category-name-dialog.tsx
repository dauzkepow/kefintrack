/** Modal satu isian untuk menambah atau mengganti nama kategori (DESIGN L-09). */
import { useRef } from 'react'
import { KeyboardAvoidingView, Modal, ScrollView, View, type TextInput } from 'react-native'

import { AppText } from '@/components/app-text'
import { Button } from '@/components/button'
import { TextField } from '@/components/text-field'
import { useReduceMotion } from '@/components/use-reduce-motion'
import { CATEGORY_TEXT, FIELD_ERROR_TEXT, FORM_TEXT } from '@/constants/texts'
import { CATEGORY_NAME_MAX_LENGTH } from '@/lib/category-name'
import type { ErrorCode } from '@/lib/errors'

/** Prop CategoryNameDialog: judul, isian, error, dan aksi. */
type CategoryNameDialogProps = {
  title: string
  name: string
  errorCode: ErrorCode | null
  onChangeName: (name: string) => void
  onSave: () => void
  onCancel: () => void
}

/**
 * Menampilkan modal isian nama. Dipasang hanya saat terbuka. Tombol kembali Android sama
 * dengan "Batal"; keyboard terbuka sendiri dan tidak menutupi tombol.
 *
 * @param props `title`; `name` isi; `errorCode` kesalahan terakhir; `onChangeName`;
 *   `onSave`; `onCancel`.
 * @returns modal.
 */
export function CategoryNameDialog({
  title,
  name,
  errorCode,
  onChangeName,
  onSave,
  onCancel,
}: CategoryNameDialogProps) {
  const isMotionReduced = useReduceMotion()
  const inputRef = useRef<TextInput>(null)
  // Error tanpa teks khusus (misalnya gagal menulis) memakai pesan gagal simpan.
  const errorMessage = errorCode ? (FIELD_ERROR_TEXT[errorCode] ?? FORM_TEXT.saveFailed) : undefined

  return (
    <Modal
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType={isMotionReduced ? 'none' : 'fade'}
      // `autoFocus` sering gagal membuka keyboard di dalam Modal Android.
      onShow={() => inputRef.current?.focus()}
      onRequestClose={onCancel}
    >
      <KeyboardAvoidingView behavior="padding" className="flex-1 bg-scrim">
        {/* Bisa digulir untuk layar pendek dengan huruf besar. */}
        <ScrollView
          contentContainerClassName="grow justify-center px-4 py-4"
          keyboardShouldPersistTaps="handled"
        >
          <View accessibilityViewIsModal className="gap-3 rounded-2xl bg-surface p-4">
            <AppText variant="subtitle" accessibilityRole="header">
              {title}
            </AppText>
            <TextField
              ref={inputRef}
              label={CATEGORY_TEXT.nameLabel}
              value={name}
              onChangeText={onChangeName}
              onSubmitEditing={onSave}
              maxLength={CATEGORY_NAME_MAX_LENGTH}
              counter={`${name.length}/${CATEGORY_NAME_MAX_LENGTH}`}
              errorMessage={errorMessage}
            />
            <Button label={FORM_TEXT.save} onPress={onSave} />
            <Button label={CATEGORY_TEXT.cancel} variant="secondary" onPress={onCancel} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  )
}
