/** Layar kunci (DESIGN L-02, PRD F-03.2): tanpa data, sapaan, atau avatar. */
import { useState } from 'react'

import { Button } from '@/components/button'
import { FORGOT_PIN_TEXT, PIN_TEXT } from '@/constants/texts'
import { ForgotPinScreen } from '@/features/kunci/forgot-pin-screen'
import { PinPadScreen } from '@/features/kunci/pin-pad-screen'
import { useUnlock } from '@/features/kunci/use-unlock'

/** Prop UnlockScreen: aksi bila PIN benar, hilang, akan diganti, atau data sudah dihapus. */
type UnlockScreenProps = {
  onUnlock: () => void
  onPinLost: () => void
  onPinReset: () => void
  onErased: () => void
}

/**
 * Meminta PIN atau biometrik untuk membuka aplikasi, dengan jalan ke layar Lupa PIN.
 *
 * @param props `onUnlock` PIN benar; `onPinLost` data PIN hilang atau rusak;
 *   `onPinReset` biometrik lolos di Lupa PIN; `onErased` semua data sudah dihapus.
 * @returns layar PIN atau layar Lupa PIN.
 */
export function UnlockScreen({ onUnlock, onPinLost, onPinReset, onErased }: UnlockScreenProps) {
  const { submit, ...status } = useUnlock(onUnlock, onPinLost)
  const [isForgotten, setIsForgotten] = useState(false)

  if (isForgotten) {
    return (
      <ForgotPinScreen
        onBack={() => setIsForgotten(false)}
        onPinReset={onPinReset}
        onErased={onErased}
      />
    )
  }

  return (
    <PinPadScreen
      title={PIN_TEXT.enter}
      onComplete={submit}
      footer={
        <Button label={FORGOT_PIN_TEXT.link} variant="text" onPress={() => setIsForgotten(true)} />
      }
      {...status}
    />
  )
}
