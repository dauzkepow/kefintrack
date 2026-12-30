/** Pratinjau kamera hidup dengan bingkai tipis, beserta laporan kesiapannya. */
import { CameraView } from 'expo-camera'
import { useEffect, type RefObject } from 'react'
import { StyleSheet, View } from 'react-native'

/** Prop LiveCamera: ref untuk memotret, laporan siap, dan laporan gagal. */
type LiveCameraProps = {
  cameraRef: RefObject<CameraView | null>
  onReadyChange: (isReady: boolean) => void
  onError: () => void
}

/**
 * Menyalakan kamera belakang. Kesiapan dicabut setiap kamera dilepas, karena memotret
 * sebelum `onCameraReady` di Android bisa tidak pernah dijawab.
 *
 * @param props `cameraRef` dipasang ke `CameraView`; `onReadyChange` harus stabil antar
 *   render; `onError` saat kamera gagal menyala.
 * @returns kamera dan bingkai. Efek samping: kamera menyala selama komponen terpasang.
 */
export function LiveCamera({ cameraRef, onReadyChange, onError }: LiveCameraProps) {
  useEffect(() => () => onReadyChange(false), [onReadyChange])

  return (
    <>
      <CameraView
        ref={cameraRef}
        facing="back"
        onCameraReady={() => onReadyChange(true)}
        onMountError={onError}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" className="absolute inset-4 rounded-2xl border border-surface" />
    </>
  )
}
