/** Alur layar kamera scan nota (DESIGN L-10): izin, potret, pembacaan nota, lalu isi form. */
import { router } from 'expo-router'
import { useContext } from 'react'

import { CoveredContext } from '@/components/covered-context'
import { CameraChecking } from '@/features/scan/camera-checking'
import { CameraDenied, ScanFailed } from '@/features/scan/camera-blocked'
import { CameraStage } from '@/features/scan/camera-stage'
import { useCameraAccess } from '@/features/scan/use-camera-access'
import { useReceiptScan } from '@/features/scan/use-receipt-scan'
import { replaceWithTransactionForm } from '@/features/transaksi/open-transaction'
import { TransactionForm } from '@/features/transaksi/transaction-form'

/** Menutup layar; lewat tautan langsung tidak ada layar asal, jadi ke Beranda. */
function close(): void {
  if (router.canGoBack()) router.back()
  else router.replace('/')
}

/** Ke Pengaturan untuk mengisi atau memeriksa API key; layar kamera ikut ditutup. */
function openSettings(): void {
  router.dismissTo('/pengaturan')
}

/**
 * Menampilkan kamera bila diizinkan, atau penyebab dan jalan keluarnya. Setelah nota terbaca,
 * form tambah tampil di layar ini juga, sehingga foto sementara hidup selama form terbuka dan
 * terhapus saat ditutup.
 *
 * @returns layar L-10 atau L-07. Efek samping: meminta izin kamera, menulis dan menghapus foto
 *   sementara, mengirim foto ke Gemini, dan navigasi.
 */
export function CameraScreen() {
  const isCovered = useContext(CoveredContext)
  const { access, retry } = useCameraAccess(isCovered)
  const { cameraRef, scan, takePhoto, readAgain, fail, reset } = useReceiptScan(isCovered)

  // Paling atas: isian form tidak boleh hilang hanya karena keadaan izin berubah.
  if (scan.status === 'filled') {
    const { uri, receipt } = scan
    return <TransactionForm scan={{ photoUri: uri, receipt, onRetake: reset }} />
  }
  if (access === 'checking') return <CameraChecking onClose={close} />
  if (access === 'failed') return <ScanFailed onBack={close} onRetry={retry} />
  if (access === 'denied') return <CameraDenied onBack={close} />
  if (scan.status === 'failed') return <ScanFailed onBack={close} onRetry={reset} />

  return (
    <CameraStage
      cameraRef={cameraRef}
      scan={scan}
      isCovered={isCovered}
      onCapture={() => void takePhoto()}
      onCancel={reset}
      onRetry={() => void readAgain()}
      onManual={replaceWithTransactionForm}
      onOpenSettings={openSettings}
      onClose={close}
      onCameraError={fail}
    />
  )
}
