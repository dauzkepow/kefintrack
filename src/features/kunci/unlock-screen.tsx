/** Layar kunci (DESIGN L-02, PRD F-03.2): tanpa data, sapaan, atau avatar. */
import { PIN_TEXT } from '@/constants/texts'
import { PinPadScreen } from '@/features/kunci/pin-pad-screen'
import { useUnlock } from '@/features/kunci/use-unlock'

/** Prop UnlockScreen: aksi bila PIN benar dan bila data PIN hilang. */
type UnlockScreenProps = {
  onUnlock: () => void
  onPinLost: () => void
}

/**
 * Meminta PIN atau biometrik untuk membuka aplikasi.
 *
 * @param props `onUnlock` PIN benar; `onPinLost` data PIN hilang atau rusak.
 * @returns layar PIN.
 */
export function UnlockScreen({ onUnlock, onPinLost }: UnlockScreenProps) {
  const { submit, ...status } = useUnlock(onUnlock, onPinLost)

  return <PinPadScreen title={PIN_TEXT.enter} onComplete={submit} {...status} />
}
