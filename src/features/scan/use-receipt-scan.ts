/** Keadaan satu kali scan: potret, pembacaan nota, lalu isi form atau penyebab gagal. */
import type { CameraView } from 'expo-camera'
import { useCallback, useRef, useState } from 'react'

import { useScanSession } from '@/features/scan/use-scan-session'
import { toErrorCode, type ErrorCode } from '@/lib/errors'
import type { Receipt } from '@/lib/validate-receipt'
import { discardTempPhoto, preparePhoto } from '@/services/photos'
import { readReceipt } from '@/services/scan'

/**
 * Tahap scan; `uri` menunjuk foto sementara yang sudah dikecilkan. `failed` berarti kamera atau
 * pengolahan foto gagal; `unread` berarti fotonya ada tetapi nota tidak bisa dibaca.
 */
export type ScanState =
  | { status: 'ready' | 'capturing' | 'failed' }
  | { status: 'reading'; uri: string | null }
  | { status: 'unread'; uri: string; errorCode: ErrorCode }
  | { status: 'filled'; uri: string; receipt: Receipt }

/**
 * Memotret, mengecilkan, membaca nota, dan membuang foto sementara yang tidak dipakai. Hasil
 * yang datang setelah dibatalkan, terkunci, atau layar ditutup tidak mengubah apa pun.
 *
 * @param isCovered layar tertutup kunci atau aplikasi di belakang; scan yang berjalan dibatalkan.
 * @returns `cameraRef` untuk `CameraView`; `scan` tahap sekarang; `takePhoto` memotret lalu
 *   membaca (ketukan ganda diabaikan); `readAgain` mengirim ulang foto yang sama; `fail` menandai
 *   kamera gagal; `reset` membuang foto dan kembali siap. Efek samping: menulis dan menghapus
 *   file di cache, dan permintaan jaringan.
 */
export function useReceiptScan(isCovered: boolean) {
  const cameraRef = useRef<CameraView>(null)
  const [scan, setScan] = useState<ScanState>({ status: 'ready' })
  const session = useScanSession(isCovered)
  const { discard } = session

  /** Kembali ke pratinjau kamera. */
  const reset = useCallback(() => {
    discard()
    setScan({ status: 'ready' })
  }, [discard])

  const isRunning = scan.status === 'capturing' || scan.status === 'reading'

  // Disesuaikan saat render, agar layar tidak sempat menampilkan scan yang sudah dibatalkan.
  if (isCovered && isRunning) setScan({ status: 'ready' })

  /** Membaca foto yang sudah dikecilkan. */
  const read = async (uri: string, current: number) => {
    setScan({ status: 'reading', uri })
    try {
      const receipt = await readReceipt(uri, session.createSignal())
      if (!session.isCurrent(current)) return
      // Form sudah terisi; kunci sesudah ini tidak boleh membuang fotonya.
      session.finish()
      setScan({ status: 'filled', uri, receipt })
    } catch (error) {
      if (!session.isCurrent(current)) return
      session.finish()
      const errorCode = toErrorCode(error)
      console.warn(errorCode)
      setScan({ status: 'unread', uri, errorCode })
    }
  }

  /** Memotret, mengecilkan, lalu membaca. */
  const takePhoto = async () => {
    const camera = cameraRef.current
    if (!camera) return
    const current = session.begin()
    if (current === null) return
    setScan({ status: 'capturing' })
    try {
      const picture = await camera.takePictureAsync()
      // Kamera dilepas begitu foto didapat.
      if (session.isCurrent(current)) setScan({ status: 'reading', uri: null })
      const uri = await preparePhoto(picture.uri)
      if (!session.isCurrent(current)) return discardTempPhoto(uri)
      session.holdPhoto(uri)
      await read(uri, current)
    } catch {
      if (!session.isCurrent(current)) return
      session.finish()
      console.warn('UNKNOWN')
      setScan({ status: 'failed' })
    }
  }

  /** Mengirim ulang foto yang gagal dibaca. */
  const readAgain = async () => {
    if (scan.status !== 'unread') return
    const current = session.begin()
    if (current !== null) await read(scan.uri, current)
  }

  const fail = () => setScan({ status: 'failed' })

  return { cameraRef, scan, takePhoto, readAgain, fail, reset }
}
