/** Keadaan satu kali potret: siap, memproses, pratinjau, atau gagal. */
import type { CameraView } from 'expo-camera'
import { useCallback, useEffect, useRef, useState } from 'react'

import { discardTempPhoto, preparePhoto } from '@/services/photos'

/** Tahap potret; `uri` menunjuk foto sementara yang sudah dikecilkan. */
export type CaptureState =
  { status: 'ready' | 'processing' } | { status: 'preview'; uri: string } | { status: 'failed' }

/**
 * Memotret, mengecilkan, dan membuang foto sementara yang tidak dipakai.
 *
 * @returns `cameraRef` untuk dipasang di `CameraView`; `capture` tahap sekarang; `takePhoto`
 *   memotret (ketukan ganda diabaikan); `fail` menandai kamera gagal; `reset` membuang foto
 *   dan kembali siap. Efek samping: menulis dan menghapus file di cache, juga saat layar ditutup.
 */
export function usePhotoCapture() {
  const cameraRef = useRef<CameraView>(null)
  const [capture, setCapture] = useState<CaptureState>({ status: 'ready' })
  // Nomor percobaan: hasil yang datang setelah dibatalkan atau ditutup harus dibuang.
  const attempt = useRef(0)
  const isBusy = useRef(false)
  const photoUri = useRef<string | null>(null)

  /** Membatalkan percobaan berjalan dan menghapus foto yang masih disimpan. */
  const discard = useCallback(() => {
    attempt.current += 1
    isBusy.current = false
    if (photoUri.current) discardTempPhoto(photoUri.current)
    photoUri.current = null
  }, [])

  useEffect(() => discard, [discard])

  /** Memotret lalu mengecilkan foto. */
  const takePhoto = async () => {
    const camera = cameraRef.current
    if (!camera || isBusy.current) return
    isBusy.current = true
    const current = ++attempt.current
    setCapture({ status: 'processing' })
    try {
      const picture = await camera.takePictureAsync()
      const uri = await preparePhoto(picture.uri)
      if (current !== attempt.current) return discardTempPhoto(uri)
      photoUri.current = uri
      setCapture({ status: 'preview', uri })
    } catch {
      if (current !== attempt.current) return
      console.warn('UNKNOWN')
      setCapture({ status: 'failed' })
    }
  }

  /** Kembali ke pratinjau kamera. */
  const reset = () => {
    discard()
    setCapture({ status: 'ready' })
  }

  const fail = () => setCapture({ status: 'failed' })

  return { cameraRef, capture, takePhoto, fail, reset }
}
