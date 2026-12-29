/** Hitung mundur tahanan setelah terlalu sering salah PIN (PRD F-03.4). */
import { useCallback, useEffect, useState } from 'react'

const MS_PER_SECOND = 1000

/**
 * Menghitung mundur sisa tahanan. Waktu jam HP diubah menjadi jam monoton saat diterima,
 * sehingga mengubah jam tidak memengaruhi hitungan.
 *
 * @returns `secondsLeft` (0 bila tidak ditahan) dan `startHold`, yang menerima waktu
 *   berakhir dalam epoch ms. Efek samping: memasang pewaktu selama ditahan.
 */
export function usePinHold() {
  const [deadline, setDeadline] = useState<number | null>(null)
  const [secondsLeft, setSecondsLeft] = useState(0)

  const startHold = useCallback((lockedUntil: number) => {
    const remainingMs = lockedUntil - Date.now()
    setDeadline(performance.now() + remainingMs)
    setSecondsLeft(Math.max(0, Math.ceil(remainingMs / MS_PER_SECOND)))
  }, [])

  useEffect(() => {
    if (deadline === null) return
    const timer = setInterval(() => {
      const remainingMs = deadline - performance.now()
      setSecondsLeft(Math.max(0, Math.ceil(remainingMs / MS_PER_SECOND)))
      if (remainingMs <= 0) setDeadline(null)
    }, MS_PER_SECOND)
    return () => clearInterval(timer)
  }, [deadline])

  return { secondsLeft, startHold }
}
