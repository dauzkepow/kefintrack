/** Layar saat PIN pernah dibuat tetapi datanya hilang atau rusak (kunci Keystore hilang). */
import { ArrowClockwiseIcon } from 'phosphor-react-native/src/icons/ArrowClockwise'
import { View } from 'react-native'

import { Button } from '@/components/button'
import { FieldError } from '@/components/field-error'
import { DATABASE_TEXT, PIN_TEXT } from '@/constants/texts'
import { LockNotice, LockScreenFrame } from '@/features/kunci/lock-screen-frame'
import { usePinRecovery } from '@/features/kunci/use-pin-recovery'

/** Prop LostPinScreen: dua jalan keluar. */
type LostPinScreenProps = {
  onCreate: () => void
  onRetry: () => void
}

/**
 * Memberi tahu bahwa PIN lama tidak bisa dibaca. Data tidak dihapus, dan PIN baru hanya bisa
 * dibuat setelah lolos biometrik atau kunci layar HP.
 *
 * @param props `onCreate` pemilik HP lolos verifikasi; `onRetry` membaca ulang.
 * @returns layar penuh.
 */
export function LostPinScreen({ onCreate, onRetry }: LostPinScreenProps) {
  const { errorMessage, authorize } = usePinRecovery(onCreate)

  return (
    <LockScreenFrame>
      <LockNotice title={PIN_TEXT.lostTitle} message={PIN_TEXT.lostMessage}>
        <View accessibilityLiveRegion="polite">
          <FieldError message={errorMessage} />
        </View>
      </LockNotice>
      <View className="gap-3">
        <Button
          label={DATABASE_TEXT.retry}
          icon={ArrowClockwiseIcon}
          variant="text"
          onPress={onRetry}
        />
        <Button label={PIN_TEXT.lostCreate} onPress={authorize} />
      </View>
    </LockScreenFrame>
  )
}
