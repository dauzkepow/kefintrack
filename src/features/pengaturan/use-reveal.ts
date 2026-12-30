/** Hook tampil atau sembunyi untuk isian rahasia. */
import { useFocusEffect } from 'expo-router'
import { useCallback, useContext, useState } from 'react'

import { CoveredContext } from '@/components/covered-context'

/**
 * Menyimpan pilihan "lihat", dan menyembunyikan lagi saat pindah layar atau menu serta saat
 * aplikasi terkunci atau ke latar belakang.
 *
 * @returns `isRevealed`, `toggleReveal`, dan `hide`. Efek samping: memantau fokus layar.
 */
export function useReveal() {
  const [isRevealed, setIsRevealed] = useState(false)
  const isCovered = useContext(CoveredContext)
  const hide = useCallback(() => setIsRevealed(false), [])

  // Layar tab tetap terpasang saat ditinggal, jadi harus disembunyikan saat kehilangan fokus.
  useFocusEffect(useCallback(() => hide, [hide]))

  // Diubah saat render, bukan lewat efek, agar tidak ada satu bingkai pun yang masih terlihat.
  if (isCovered && isRevealed) setIsRevealed(false)

  return { isRevealed, toggleReveal: () => setIsRevealed((previous) => !previous), hide }
}
