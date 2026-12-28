/** Hook waktu sekarang untuk label "Hari ini" dan "Kemarin". */
import { useEffect, useState } from 'react'
import { AppState } from 'react-native'

/**
 * Mengambil waktu sekarang, diperbarui setiap aplikasi kembali ke depan. Tanpa ini layar
 * yang tetap terpasang semalaman masih menyebut transaksi kemarin "Hari ini".
 *
 * @returns epoch ms. Efek samping: mendengarkan perubahan status aplikasi.
 */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(Date.now())
    })
    return () => subscription.remove()
  }, [])

  return now
}
