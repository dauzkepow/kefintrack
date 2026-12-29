/** Hook agar pesan error form tetap terlihat di layar kecil atau saat keyboard terbuka. */
import { useRef } from 'react'
import { Keyboard, type LayoutChangeEvent, type ScrollView } from 'react-native'

import type { ErrorCode } from '@/lib/errors'

/**
 * Menggulir form ke isian yang ditolak.
 *
 * @returns `scrollRef` untuk ScrollView form; `onDateLayout` untuk pembungkus isian tanggal;
 *   `revealError` menampilkan isian milik satu kode error. Efek samping `revealError`:
 *   menggulir, dan untuk tanggal juga menutup keyboard.
 */
export function useRevealError() {
  const scrollRef = useRef<ScrollView>(null)
  const dateTop = useRef(0)

  /** Mencatat letak isian tanggal di dalam isi ScrollView. */
  const onDateLayout = (event: LayoutChangeEvent) => {
    dateTop.current = event.nativeEvent.layout.y
  }

  /** Menampilkan isian yang salah; kode tanpa isian sendiri sudah tampil di atas "Simpan". */
  const revealError = (code?: ErrorCode) => {
    if (code === 'AMOUNT_REQUIRED') scrollRef.current?.scrollTo({ y: 0 })
    if (code !== 'DATE_IN_FUTURE') return
    // Tanggal ada di bawah, di area yang tertutup keyboard.
    Keyboard.dismiss()
    scrollRef.current?.scrollTo({ y: dateTop.current })
  }

  return { scrollRef, onDateLayout, revealError }
}
