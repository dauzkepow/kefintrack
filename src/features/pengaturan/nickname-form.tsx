/** Isian "Nama panggilan" dan tombol "Simpan" (DESIGN L-14). */
import { View } from 'react-native'

import { Button } from '@/components/button'
import { FieldError } from '@/components/field-error'
import { TextField } from '@/components/text-field'
import { DATABASE_TEXT, FIELD_ERROR_TEXT, FORM_TEXT, PROFILE_TEXT } from '@/constants/texts'
import { useNicknameForm } from '@/features/pengaturan/use-nickname-form'
import { NICKNAME_MAX_LENGTH } from '@/lib/validate-nickname'

/** Prop NicknameForm: permintaan membaca ulang. */
type NicknameFormProps = {
  onRetry: () => void
}

/**
 * Menampilkan isian nama panggilan. Selama belum terbaca isian dan tombol tidak bisa dipakai,
 * agar nama lama tidak tertimpa isian kosong.
 *
 * @param props `onRetry` dipanggil saat "Coba lagi".
 * @returns pesan gagal baca dengan "Coba lagi", atau isian dengan tombol "Simpan".
 */
export function NicknameForm({ onRetry }: NicknameFormProps) {
  const { value, errorCode, isLoaded, isFailed, changeName, save } = useNicknameForm()
  // Error tanpa teks khusus (misalnya gagal menulis) memakai pesan gagal simpan.
  const errorMessage = errorCode ? (FIELD_ERROR_TEXT[errorCode] ?? FORM_TEXT.saveFailed) : undefined

  if (isFailed) {
    return (
      <View className="gap-3">
        <FieldError message={DATABASE_TEXT.readFailed} />
        <Button label={DATABASE_TEXT.retry} variant="secondary" onPress={onRetry} />
      </View>
    )
  }

  return (
    <View className="gap-3">
      <TextField
        label={PROFILE_TEXT.nickname}
        value={value}
        editable={isLoaded}
        onChangeText={changeName}
        onSubmitEditing={save}
        maxLength={NICKNAME_MAX_LENGTH}
        counter={`${value.length}/${NICKNAME_MAX_LENGTH}`}
        errorMessage={errorMessage}
      />
      <Button label={FORM_TEXT.save} onPress={isLoaded ? save : undefined} />
    </View>
  )
}
