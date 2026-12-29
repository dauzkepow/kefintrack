/** Hook waktu sekarang untuk teks yang bergantung jam: "Hari ini", "Kemarin", dan sapaan. */
import { useEffect, useState } from 'react'
import { AppState } from 'react-native'

import { getMillisecondsUntilNextDay } from '@/lib/date-time'

/**
 * Mengambil waktu sekarang, diperbarui setiap aplikasi kembali ke depan dan setiap batas
 * waktu berikutnya (bawaan: tengah malam). Tanpa ini layar yang tetap terpasang masih menyebut transaksi kemarin "Hari ini".
 *
 * @param getDelay jarak (ms) dari suatu waktu ke pembaruan berikutnya. Harus fungsi tetap di
 *   luar komponen agar timer tidak dipasang ulang tiap render.
 * @returns epoch ms. Efek samping: mendengarkan perubahan status aplikasi
 *   dan memasang timer.
 */
export function useNow(getDelay = getMillisecondsUntilNextDay): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(Date.now())
    })
    return () => subscription.remove()
  }, [])

  // Dipasang ulang setiap `now` berubah, sehingga selalu menunggu batas berikutnya.
  useEffect(() => {
    const timer = setTimeout(() => setNow(Date.now()), getDelay(Date.now()))
    return () => clearTimeout(timer)
  }, [now, getDelay])

  return now
}
