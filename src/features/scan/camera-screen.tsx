/** Alur layar kamera scan nota (DESIGN L-10): izin, potret, dan pratinjau. */
import { router } from 'expo-router'
import { useContext } from 'react'

import { CoveredContext } from '@/components/covered-context'
import { CameraChecking } from '@/features/scan/camera-checking'
import { CameraDenied, ScanFailed } from '@/features/scan/camera-blocked'
import { CameraStage } from '@/features/scan/camera-stage'
import { useCameraAccess } from '@/features/scan/use-camera-access'
import { usePhotoCapture } from '@/features/scan/use-photo-capture'

/** Menutup layar; lewat tautan langsung tidak ada layar asal, jadi ke Beranda. */
function close(): void {
  if (router.canGoBack()) router.back()
  else router.replace('/')
}

/**
 * Menampilkan kamera bila diizinkan, atau penyebab dan jalan keluarnya.
 *
 * @returns layar L-10. Efek samping: meminta izin kamera, menulis dan menghapus foto
 *   sementara, dan navigasi kembali.
 */
export function CameraScreen() {
  const isCovered = useContext(CoveredContext)
  const { access, retry } = useCameraAccess(isCovered)
  const { cameraRef, capture, takePhoto, fail, reset } = usePhotoCapture()

  if (access === 'checking') return <CameraChecking onClose={close} />
  if (access === 'failed') return <ScanFailed onBack={close} onRetry={retry} />
  if (access === 'denied') return <CameraDenied onBack={close} />
  if (capture.status === 'failed') return <ScanFailed onBack={close} onRetry={reset} />

  return (
    <CameraStage
      cameraRef={cameraRef}
      capture={capture}
      isCovered={isCovered}
      onCapture={() => void takePhoto()}
      onCancel={reset}
      onClose={close}
      onCameraError={fail}
    />
  )
}
