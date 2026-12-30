/**
 * Sesi scan: nomor percobaan, kunci ketukan ganda, permintaan yang berjalan, dan foto
 * sementara yang harus dibuang bila tidak jadi dipakai.
 */
import { useCallback, useEffect, useRef } from 'react'

import { discardTempPhoto } from '@/services/photos'

/**
 * Mengelola hidup satu percobaan scan. Percobaan dibatalkan sendiri saat layar ditutup, atau
 * saat tertutup kunci selagi masih berjalan.
 *
 * @param isCovered layar tertutup kunci atau aplikasi di belakang.
 * @returns `begin` memulai percobaan dan memberi nomornya, atau `null` bila masih ada yang
 *   berjalan; `isCurrent` nomor itu belum dibatalkan; `finish` percobaan selesai (foto tetap
 *   disimpan); `createSignal` sinyal pembatalan untuk satu permintaan; `holdPhoto` mencatat foto
 *   yang harus dibuang nanti; `discard` membatalkan percobaan, memutus permintaan, dan menghapus
 *   foto. Efek samping: menghapus file di cache.
 */
export function useScanSession(isCovered: boolean) {
  // Nomor percobaan: hasil yang datang setelah dibatalkan atau ditutup harus dibuang.
  const attempt = useRef(0)
  const isBusy = useRef(false)
  const photoUri = useRef<string | null>(null)
  const request = useRef<AbortController | null>(null)

  /** Membatalkan percobaan berjalan, permintaannya, dan menghapus foto yang masih disimpan. */
  const discard = useCallback(() => {
    attempt.current += 1
    isBusy.current = false
    request.current?.abort()
    if (photoUri.current) discardTempPhoto(photoUri.current)
    photoUri.current = null
  }, [])

  useEffect(() => discard, [discard])

  useEffect(() => {
    if (isCovered && isBusy.current) discard()
  }, [isCovered, discard])

  /** Memulai percobaan baru. */
  const begin = (): number | null => {
    if (isBusy.current) return null
    isBusy.current = true
    return ++attempt.current
  }

  /** Memeriksa percobaan belum dibatalkan atau digantikan. */
  const isCurrent = (id: number) => id === attempt.current

  /** Melepas kunci tanpa membuang foto. */
  const finish = () => {
    isBusy.current = false
  }

  /** Membuat sinyal pembatalan yang dipakai `discard`. */
  const createSignal = () => {
    request.current = new AbortController()
    return request.current.signal
  }

  /** Mencatat foto sementara milik percobaan ini. */
  const holdPhoto = (uri: string) => {
    photoUri.current = uri
  }

  return { begin, isCurrent, finish, createSignal, holdPhoto, discard }
}
