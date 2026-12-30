/** Isian "API key Gemini" tersembunyi dengan tombol lihat, "Simpan", dan "Tes API key" (L-14). */
import { EyeIcon } from 'phosphor-react-native/src/icons/Eye'
import { EyeSlashIcon } from 'phosphor-react-native/src/icons/EyeSlash'
import { useRef } from 'react'
import { Pressable, TextInput, View } from 'react-native'

import { Button } from '@/components/button'
import { FieldError } from '@/components/field-error'
import { TextField } from '@/components/text-field'
import colors from '@/constants/colors'
import { ICON_SIZE } from '@/constants/layout'
import { API_KEY_TEXT, DATABASE_TEXT, FIELD_ERROR_TEXT, FORM_TEXT } from '@/constants/texts'
import { ApiKeyTest } from '@/features/pengaturan/api-key-test'
import { useApiKeyForm } from '@/features/pengaturan/use-api-key-form'

/** Prop RevealButton: keadaan tampil dan aksi ketuk. */
type RevealButtonProps = {
  isRevealed: boolean
  onPress: () => void
}

/**
 * Tombol mata berukuran sentuh 48 dp untuk menampilkan atau menyembunyikan API key.
 *
 * @param props `isRevealed` isian sedang terlihat; `onPress` membalik keadaan.
 * @returns tombol ikon berlabel untuk pembaca layar.
 */
function RevealButton({ isRevealed, onPress }: RevealButtonProps) {
  const RevealIcon = isRevealed ? EyeSlashIcon : EyeIcon

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isRevealed ? API_KEY_TEXT.hide : API_KEY_TEXT.show}
      onPress={onPress}
      className="-mr-3 h-12 w-12 items-center justify-center rounded-full active:bg-surface-muted"
    >
      <RevealIcon size={ICON_SIZE.button} color={colors.text.muted} />
    </Pressable>
  )
}

/**
 * Menampilkan isian API key. Autokoreksi, saran keyboard, dan isi otomatis dimatikan agar key
 * tidak dipelajari atau disimpan aplikasi lain. Tanpa props.
 *
 * @returns pesan gagal baca dengan "Coba lagi", atau isian dengan tombol "Simpan" dan tes.
 */
export function ApiKeyForm() {
  const form = useApiKeyForm()
  const inputRef = useRef<TextInput>(null)
  // Error tanpa teks khusus (misalnya gagal menulis) memakai pesan gagal simpan.
  const errorMessage = form.errorCode
    ? (FIELD_ERROR_TEXT[form.errorCode] ?? FORM_TEXT.saveFailed)
    : undefined

  if (form.isFailed) {
    return (
      <View className="gap-3">
        <FieldError message={DATABASE_TEXT.readFailed} />
        <Button label={DATABASE_TEXT.retry} variant="secondary" onPress={form.reload} />
      </View>
    )
  }

  return (
    <View className="gap-3">
      <TextField
        ref={inputRef}
        label={API_KEY_TEXT.label}
        value={form.value}
        // Dikunci saat tes agar hasilnya tidak ditujukan ke key yang sudah berubah.
        editable={form.isLoaded && !form.isTesting}
        onChangeText={form.changeKey}
        onSubmitEditing={form.save}
        secureTextEntry={!form.isRevealed}
        // `visible-password` mematikan saran keyboard, tetapi membatalkan `secureTextEntry`.
        keyboardType={form.isRevealed ? 'visible-password' : 'default'}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        importantForAutofill="no"
        // Tempelan mengganti key lama, bukan menyambung ke teks yang tidak terlihat.
        selectTextOnFocus
        errorMessage={errorMessage}
        trailing={<RevealButton isRevealed={form.isRevealed} onPress={form.toggleReveal} />}
      />
      <Button label={FORM_TEXT.save} onPress={form.isLoaded ? form.save : undefined} />
      <ApiKeyTest
        isTesting={form.isTesting}
        errorCode={form.testErrorCode}
        onTest={() => void form.test()}
        onCheckKey={() => inputRef.current?.focus()}
      />
    </View>
  )
}
