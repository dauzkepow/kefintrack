/** Bagian bawah layar kamera: petunjuk dan tombol sesuai tahap potret. */
import { ActivityIndicator, View } from 'react-native'

import { AppText } from '@/components/app-text'
import { Button } from '@/components/button'
import colors from '@/constants/colors'
import { SCAN_TEXT } from '@/constants/texts'
import { ShutterButton } from '@/features/scan/shutter-button'
import type { CaptureState } from '@/features/scan/use-photo-capture'

/** Prop CameraFooter: tahap potret dan aksinya. */
type CameraFooterProps = {
  status: Exclude<CaptureState['status'], 'failed'>
  isCameraReady: boolean
  onCapture: () => void
  onCancel: () => void
}

/**
 * Menampilkan petunjuk dan tombol potret, atau "Batal" setelah memotret.
 *
 * @param props `status` tahap potret; `isCameraReady` tombol potret boleh ditekan;
 *   `onCapture` memotret; `onCancel` membuang foto.
 * @returns isi bagian bawah layar.
 */
export function CameraFooter({ status, isCameraReady, onCapture, onCancel }: CameraFooterProps) {
  if (status === 'ready') {
    return (
      <View className="items-center gap-4 py-4">
        <AppText tone="onPrimary">{SCAN_TEXT.hint}</AppText>
        <ShutterButton isDisabled={!isCameraReady} onPress={onCapture} />
      </View>
    )
  }

  return (
    <View className="gap-4 px-4 py-4">
      {status === 'processing' && (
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
