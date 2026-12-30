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
import type { CaptureState } from '@/features/scan/use-photo-capture'

/** Prop CameraStage: kamera, tahap potret, dan aksinya. */
type CameraStageProps = {
  cameraRef: RefObject<CameraView | null>
  capture: Exclude<CaptureState, { status: 'failed' }>
  isCovered: boolean
  onCapture: () => void
  onCancel: () => void
  onClose: () => void
  onCameraError: () => void
}

/** Prop Viewfinder: bagian `CameraStage` yang menentukan isi bingkai. */
type ViewfinderProps = Pick<
  CameraStageProps,
  'cameraRef' | 'capture' | 'isCovered' | 'onCameraError'
> & {
  onReadyChange: (isReady: boolean) => void
}

/**
 * Menampilkan foto diam, atau kamera dengan bingkai tipis.
 *
 * @param props `cameraRef`, `capture`, `isCovered` (kamera dilepas saat terkunci atau di
 *   belakang, agar tidak menyala di balik kunci), `onCameraError`, `onReadyChange`.
 * @returns isi bingkai. Efek samping: kamera menyala selama `LiveCamera` terpasang.
 */
function Viewfinder(props: ViewfinderProps) {
  const { capture, isCovered } = props

  if (capture.status === 'preview') {
    return (
      <Image
        accessibilityLabel={SCAN_TEXT.photo}
        source={{ uri: capture.uri }}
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
      <CameraFooter
        status={props.capture.status}
        isCameraReady={isCameraReady}
        onCapture={props.onCapture}
        onCancel={props.onCancel}
      />
    </View>
  )
}
