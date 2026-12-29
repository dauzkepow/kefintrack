/** Layar Lupa PIN (DESIGN L-03, PRD F-03.6 dan F-03.7). */
import { LockKey } from 'phosphor-react-native'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText } from '@/components/app-text'
import { Button } from '@/components/button'
import { FieldError } from '@/components/field-error'
import colors from '@/constants/colors'
import { FOOTER_GAP, ICON_SIZE } from '@/constants/layout'
import { BIOMETRIC_TEXT, FORGOT_PIN_TEXT, PIN_TEXT } from '@/constants/texts'
import { EraseConfirmDialogs } from '@/features/kunci/erase-confirm-dialogs'
import { useEraseData } from '@/features/kunci/use-erase-data'
import { usePinReset } from '@/features/kunci/use-pin-reset'

// Lewat `style`, karena `className` akan menimpa gaya token milik AppText.
const CENTERED_TEXT = { textAlign: 'center' } as const

/** Prop ForgotPinScreen: kembali ke layar kunci, buat PIN baru, atau data sudah dihapus. */
type ForgotPinScreenProps = {
  onBack: () => void
  onPinReset: () => void
  onErased: () => void
}

/** Prop ForgotPinActions: keadaan dan aksi tombol. */
type ForgotPinActionsProps = {
  onBack: () => void
  onBiometric?: () => void
  onErase: () => void
  isErasing: boolean
}

/**
 * Tombol di bawah layar. Dengan biometrik, aksi utamanya membuat PIN baru tanpa kehilangan
 * data dan "Hapus data" hanya tautan; tanpa biometrik, "Hapus data" tombol merah.
 *
 * @param props `onBack` kembali; `onBiometric` diisi bila biometrik aktif; `onErase` minta
 *   hapus; `isErasing` penghapusan berjalan, sehingga hanya tombol berputar yang tampil.
 * @returns tumpukan tombol.
 */
function ForgotPinActions({ onBack, onBiometric, onErase, isErasing }: ForgotPinActionsProps) {
  if (isErasing) {
    return <Button label={FORGOT_PIN_TEXT.erasing} variant="danger" isLoading />
  }

  return (
    <View className="gap-3">
      <Button label={PIN_TEXT.back} variant="text" onPress={onBack} />
      {onBiometric && <Button label={BIOMETRIC_TEXT.unlock} onPress={onBiometric} />}
      <Button
        label={FORGOT_PIN_TEXT.erase}
        variant={onBiometric ? 'dangerText' : 'danger'}
        onPress={onErase}
      />
    </View>
  )
}

/**
 * Menawarkan jalan masuk bagi yang lupa PIN.
 *
 * @param props `onBack` kembali ke layar kunci; `onPinReset` biometrik lolos; `onErased`
 *   semua data sudah dihapus.
 * @returns layar penuh beserta dialog konfirmasi.
 */
export function ForgotPinScreen({ onBack, onPinReset, onErased }: ForgotPinScreenProps) {
  const insets = useSafeAreaInsets()
  const reset = usePinReset(onPinReset)
  const erase = useEraseData(onErased)

  return (
    <ScrollView
      className="flex-1 bg-bg"
      contentContainerClassName="grow justify-between gap-6 px-4"
      contentContainerStyle={{
        paddingTop: insets.top + FOOTER_GAP,
        paddingBottom: insets.bottom + FOOTER_GAP,
      }}
    >
      <View className="flex-1 items-center justify-center gap-4">
        <LockKey size={ICON_SIZE.state} color={colors.warning.DEFAULT} />
        <AppText variant="title" accessibilityRole="header" style={CENTERED_TEXT}>
          {FORGOT_PIN_TEXT.title}
        </AppText>
        {reset.isOffered === false && (
          <AppText tone="muted" style={CENTERED_TEXT}>
            {FORGOT_PIN_TEXT.explanation}
          </AppText>
        )}
        <View accessibilityLiveRegion="polite">
          <FieldError message={erase.errorMessage ?? reset.message} />
        </View>
      </View>
      {/* Ditahan sampai kemampuan biometrik terbaca, agar tombol tidak berganti di bawah jari. */}
      {reset.isOffered !== undefined && (
        <ForgotPinActions
          onBack={onBack}
          onBiometric={reset.isOffered ? reset.verify : undefined}
          onErase={erase.ask}
          isErasing={erase.isErasing}
        />
      )}
      <EraseConfirmDialogs erase={erase} />
    </ScrollView>
  )
}
