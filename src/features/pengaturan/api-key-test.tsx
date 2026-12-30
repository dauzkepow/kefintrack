/** Tombol "Tes API key" beserta pesan penyebab gagalnya (DESIGN L-14 dan bagian 7). */
import { View } from 'react-native'

import { Button } from '@/components/button'
import { FieldError } from '@/components/field-error'
import { API_KEY_TEST_TEXT } from '@/constants/texts'
import type { ErrorCode } from '@/lib/errors'

/** Prop ApiKeyTest: keadaan tes, penyebab gagal, dan aksi. */
type ApiKeyTestProps = {
  isTesting: boolean
  errorCode: ErrorCode | null
  onTest: () => void
  onCheckKey: () => void
}

/**
 * Menampilkan tombol tes; saat gagal ada pesan dan, bila berguna, tombol tindak lanjut.
 *
 * @param props `isTesting` tes sedang berjalan; `errorCode` penyebab gagal atau `null`;
 *   `onTest` menjalankan tes; `onCheckKey` membawa fokus ke isian.
 * @returns tombol dan pesan.
 */
export function ApiKeyTest({ isTesting, errorCode, onTest, onCheckKey }: ApiKeyTestProps) {
  const message = errorCode
    ? (API_KEY_TEST_TEXT.errors[errorCode] ?? API_KEY_TEST_TEXT.unknown)
    : undefined
  const isKeyRejected = errorCode === 'KEY_INVALID'

  return (
    <View className="gap-3">
      <Button
        label={isTesting ? API_KEY_TEST_TEXT.testing : API_KEY_TEST_TEXT.button}
        variant="secondary"
        isLoading={isTesting}
        onPress={onTest}
      />
      <FieldError message={message} />
      {/* Key kosong tidak punya tombol: isiannya ada tepat di atas. */}
      {errorCode && errorCode !== 'KEY_MISSING' && (
        <Button
          label={isKeyRejected ? API_KEY_TEST_TEXT.checkKey : API_KEY_TEST_TEXT.retry}
          variant="text"
          onPress={isKeyRejected ? onCheckKey : onTest}
        />
      )}
    </View>
  )
}
