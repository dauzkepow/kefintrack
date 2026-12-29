/** Hook waktu sekarang untuk label "Hari ini" dan "Kemarin". */
import { useEffect, useState } from 'react'
import { AppState } from 'react-native'

import { getMillisecondsUntilNextDay } from '@/lib/date-time'

/**
 * Mengambil waktu sekarang, diperbarui setiap aplikasi kembali ke depan dan setiap tengah
 * malam. Tanpa ini layar yang tetap terpasang masih menyebut transaksi kemarin "Hari ini".
 *
 * @returns epoch ms. Efek samping: mendengarkan perubahan status aplikasi
 *   dan memasang timer.
 */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(Date.now())
    })
    return () => subscription.remove()
  }, [])

  // Dipasang ulang setiap `now` berubah, sehingga selalu menunggu tengah malam berikutnya.
  useEffect(() => {
    const timer = setTimeout(() => setNow(Date.now()), getMillisecondsUntilNextDay(Date.now()))
    return () => clearTimeout(timer)
  }, [now])

  return now
}
