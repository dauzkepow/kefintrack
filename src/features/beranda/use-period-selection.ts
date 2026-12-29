/** Hook pilihan periode Beranda. */
import { useState } from 'react'

import { describePeriod, shiftAnchor, type PeriodStep } from '@/features/beranda/period-selection'
import { useNow } from '@/features/transaksi/use-now'
import { periodRange, type PeriodKind } from '@/lib/period'

/**
 * Menyimpan jenis periode (awal Bulanan) dan periode yang dibuka.
 *
 * @returns `kind`, `range`, dan `label` periode tampil; `selectKind` mengganti jenis;
 *   `shift` berpindah ke periode tetangga. Efek samping: mengikuti jam lewat `useNow`.
 */
export function usePeriodSelection() {
  const [kind, setKind] = useState<PeriodKind>('month')
  // `null` berarti periode berjalan.
  const [anchor, setAnchor] = useState<number | null>(null)
  const now = useNow()
  const range = periodRange(kind, anchor ?? now)

  return {
    kind,
    range,
    label: describePeriod(kind, range, now),
    selectKind: setKind,
    shift: (step: PeriodStep) => setAnchor(shiftAnchor(kind, range, { step, now })),
  }
}
