/** Bagian bawah layar kamera: petunjuk dan tombol sesuai tahap scan. */
import { ActivityIndicator, View } from 'react-native'

import { AppText } from '@/components/app-text'
import { Button } from '@/components/button'
import colors from '@/constants/colors'
import { SCAN_TEXT } from '@/constants/texts'
import { ScanError, type ScanErrorProps } from '@/features/scan/scan-error'
import { ShutterButton } from '@/features/scan/shutter-button'
import type { ScanState } from '@/features/scan/use-receipt-scan'

/** Prop CameraFooter: tahap scan dan aksinya. */
type CameraFooterProps = Omit<ScanErrorProps, 'errorCode'> & {
  scan: Exclude<ScanState, { status: 'failed' | 'filled' }>
  isCameraReady: boolean
  onCapture: () => void
  onCancel: () => void
}

/**
 * Menampilkan petunjuk dan tombol potret, "Batal" selama diproses, atau penyebab gagal.
 *
 * @param props `scan` tahap sekarang; `isCameraReady` tombol potret boleh ditekan;
 *   `onCapture` memotret; `onCancel` membuang foto; sisanya diteruskan ke `ScanError`.
 * @returns isi bagian bawah layar.
 */
export function CameraFooter(props: CameraFooterProps) {
  const { scan, isCameraReady, onCapture, onCancel } = props

  if (scan.status === 'ready') {
    return (
      <View className="items-center gap-4 py-4">
        <AppText tone="onPrimary">{SCAN_TEXT.hint}</AppText>
        <ShutterButton isDisabled={!isCameraReady} onPress={onCapture} />
      </View>
    )
  }
  if (scan.status === 'unread') return <ScanError {...props} errorCode={scan.errorCode} />

  return (
    <View className="gap-4 px-4 py-4">
      {scan.status === 'reading' && (
        <View className="flex-row items-center justify-center gap-2">
          <ActivityIndicator color={colors.surface.DEFAULT} />
          <AppText tone="onPrimary" accessibilityLiveRegion="polite">
            {SCAN_TEXT.reading}
          </AppText>
        </View>
      )}
      <Button label={SCAN_TEXT.cancel} variant="secondary" onPress={onCancel} />
    </View>
  )
}
