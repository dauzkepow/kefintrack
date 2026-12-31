/** Penyebab nota gagal dibaca beserta jalan keluarnya (DESIGN bagian 7). */
import { View } from 'react-native'

import { AppText } from '@/components/app-text'
import { Button } from '@/components/button'
import { SCAN_TEXT } from '@/constants/texts'
import type { ErrorCode } from '@/lib/errors'

// Lewat `style`, karena `className` akan menimpa gaya token milik AppText.
const CENTERED_TEXT = { textAlign: 'center' } as const

/** Prop ScanError: penyebab dan semua jalan keluar yang mungkin. */
export type ScanErrorProps = {
  errorCode: ErrorCode
  onRetry: () => void
  onManual: () => void
  onOpenSettings: () => void
  onCancel: () => void
}

/**
 * Memilih tombol utama menurut penyebab.
 *
 * @param props lihat `ScanErrorProps`.
 * @returns label dan aksi. Tanpa efek samping.
 */
function getMainAction({ errorCode, onRetry, onManual, onOpenSettings }: ScanErrorProps) {
  switch (errorCode) {
    case 'OFFLINE':
    case 'QUOTA_EXCEEDED':
      return { label: SCAN_TEXT.manual, onPress: onManual }
    case 'KEY_MISSING':
      return { label: SCAN_TEXT.fillKey, onPress: onOpenSettings }
    case 'KEY_INVALID':
      return { label: SCAN_TEXT.checkKey, onPress: onOpenSettings }
    default:
      return { label: SCAN_TEXT.retry, onPress: onRetry }
  }
}

/**
 * Menampilkan pesan, tombol utama, dan "Foto ulang" di bawah foto yang gagal dibaca.
 *
 * @param props `errorCode` penyebab; `onRetry` mengirim ulang foto yang sama; `onManual` ke form
 *   kosong; `onOpenSettings` ke Pengaturan; `onCancel` memotret ulang.
 * @returns isi bagian bawah layar.
 */
export function ScanError(props: ScanErrorProps) {
  const message = SCAN_TEXT.errors[props.errorCode] ?? SCAN_TEXT.failed
  const { label, onPress } = getMainAction(props)

  return (
    <View className="gap-3 px-4 py-4">
      <AppText
        tone="onPrimary"
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={CENTERED_TEXT}
      >
        {message}
      </AppText>
      <Button label={label} onPress={onPress} />
      <Button label={SCAN_TEXT.retake} variant="secondary" onPress={props.onCancel} />
    </View>
  )
}
