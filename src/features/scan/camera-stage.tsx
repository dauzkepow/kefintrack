/** Layar gelap L-10: pratinjau kamera atau foto diam, tombol tutup, dan bagian bawah. */
import type { CameraView } from 'expo-camera'
import { StatusBar } from 'expo-status-bar'
import { useState, type RefObject } from 'react'
import { Image, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { SCAN_TEXT } from '@/constants/texts'
import { CameraFooter } from '@/features/scan/camera-footer'
import { CloseButton } from '@/features/scan/close-button'
import { LiveCamera } from '@/features/scan/live-camera'
import type { ScanState } from '@/features/scan/use-receipt-scan'

/** Prop CameraStage: kamera, tahap scan, dan aksinya. */
type CameraStageProps = {
  cameraRef: RefObject<CameraView | null>
  scan: Exclude<ScanState, { status: 'failed' | 'filled' }>
  isCovered: boolean
  onCapture: () => void
  onCancel: () => void
  onRetry: () => void
  onManual: () => void
  onOpenSettings: () => void
  onClose: () => void
  onCameraError: () => void
}

/** Prop Viewfinder: bagian `CameraStage` yang menentukan isi bingkai. */
type ViewfinderProps = Pick<
  CameraStageProps,
  'cameraRef' | 'scan' | 'isCovered' | 'onCameraError'
> & {
  onReadyChange: (isReady: boolean) => void
}

/**
 * Menampilkan foto diam, atau kamera dengan bingkai tipis. Begitu foto didapat kamera dilepas.
 *
 * @param props `cameraRef`, `scan`, `isCovered` (kamera dilepas saat terkunci atau di
 *   belakang, agar tidak menyala di balik kunci), `onCameraError`, `onReadyChange`.
 * @returns isi bingkai. Efek samping: kamera menyala selama `LiveCamera` terpasang.
 */
function Viewfinder(props: ViewfinderProps) {
  const { scan, isCovered } = props

  if (scan.status === 'reading' || scan.status === 'unread') {
    // Selama foto masih dikecilkan, bingkai dibiarkan gelap.
    if (!scan.uri) return null
    return (
      <Image
        accessibilityLabel={SCAN_TEXT.photo}
        source={{ uri: scan.uri }}
        resizeMode="contain"
        style={StyleSheet.absoluteFill}
      />
    )
  }
  if (isCovered) return null

  return (
    <LiveCamera
      cameraRef={props.cameraRef}
      onReadyChange={props.onReadyChange}
      onError={props.onCameraError}
    />
  )
}

/**
 * Menyusun layar kamera: pratinjau penuh, tombol tutup di kiri atas, aksi di bawah.
 *
 * @param props lihat `CameraStageProps`.
 * @returns tampilan satu layar penuh berlatar gelap dengan ikon status bar terang.
 */
export function CameraStage(props: CameraStageProps) {
  const insets = useSafeAreaInsets()
  const [isCameraReady, setIsCameraReady] = useState(false)

  return (
    <View
      className="flex-1 bg-text"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <StatusBar style="light" />
      <View className="flex-1">
        <Viewfinder {...props} onReadyChange={setIsCameraReady} />
        <CloseButton onPress={props.onClose} />
      </View>
      <CameraFooter {...props} isCameraReady={isCameraReady} />
    </View>
  )
}
