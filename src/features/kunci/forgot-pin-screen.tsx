/** Layar Lupa PIN (DESIGN L-03, PRD F-03.6 dan F-03.7). */
import { View } from 'react-native'

import { Button } from '@/components/button'
import { FieldError } from '@/components/field-error'
import { BIOMETRIC_TEXT, FORGOT_PIN_TEXT, PIN_TEXT } from '@/constants/texts'
import { EraseConfirmDialogs } from '@/features/kunci/erase-confirm-dialogs'
import { useLockBack } from '@/features/kunci/lock-back'
import { LockNotice, LockScreenFrame } from '@/features/kunci/lock-screen-frame'
import { useEraseData } from '@/features/kunci/use-erase-data'
import { usePinReset } from '@/features/kunci/use-pin-reset'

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
 * @returns layar penuh beserta dialog konfirmasi. Efek samping: tombol Kembali HP kembali ke
 *   layar PIN.
 */
export function ForgotPinScreen({ onBack, onPinReset, onErased }: ForgotPinScreenProps) {
  const reset = usePinReset(onPinReset)
  const erase = useEraseData(onErased)
  // Tombol Kembali HP ditahan selama menghapus, sejalan dengan tombol layar yang disembunyikan.
  useLockBack(() => {
    if (!erase.isErasing) onBack()
  })

  return (
    <LockScreenFrame>
      <LockNotice
        title={FORGOT_PIN_TEXT.title}
        message={reset.isOffered === false ? FORGOT_PIN_TEXT.explanation : undefined}
      >
        <View accessibilityLiveRegion="polite">
          <FieldError message={erase.errorMessage ?? reset.message} />
        </View>
      </LockNotice>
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
    </LockScreenFrame>
  )
}
