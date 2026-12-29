/** Rentang periode dashboard: harian, mingguan, bulanan, tahunan (PRD F-02). */
import type { Range } from '@/lib/range'

/** Jenis periode yang bisa dipilih. */
export type PeriodKind = 'day' | 'week' | 'month' | 'year'

const DAYS_PER_WEEK = 7
// `Date.getDay()` menghitung Minggu sebagai 0; pergeseran ini membuat Senin menjadi 0.
const MONDAY_SHIFT = DAYS_PER_WEEK - 1

/**
 * Menentukan tengah malam awal periode dan awal periode berikutnya.
 *
 * @param kind jenis periode.
 * @param anchor waktu mana pun di dalam periode, epoch ms.
 * @returns dua waktu epoch ms menurut zona waktu HP. Tanpa efek samping.
 */
function periodBounds(kind: PeriodKind, anchor: number): [start: number, nextStart: number] {
  const date = new Date(anchor)
  const year = date.getFullYear()
  const month = date.getMonth()
  const day = date.getDate()
  // Dihitung lewat kalender, bukan kelipatan 24 jam: `Date` menggulung sendiri tanggal yang
  // melewati akhir bulan atau tahun, dan tetap benar saat pergantian jam musim.
  const at = (y: number, m: number, d: number) => new Date(y, m, d).getTime()

  switch (kind) {
    case 'day':
      return [at(year, month, day), at(year, month, day + 1)]
    case 'week': {
      const monday = day - ((date.getDay() + MONDAY_SHIFT) % DAYS_PER_WEEK)
      return [at(year, month, monday), at(year, month, monday + DAYS_PER_WEEK)]
    }
    case 'month':
      return [at(year, month, 1), at(year, month + 1, 1)]
    case 'year':
      return [at(year, 0, 1), at(year + 1, 0, 1)]
  }
}

/**
 * Menghitung rentang satu periode. Untuk periode sebelumnya atau berikutnya, panggil lagi
 * dengan `anchor` `from - 1` atau `to + 1`.
 *
 * @param kind jenis periode; minggu dimulai hari Senin.
 * @param anchor waktu mana pun di dalam periode, epoch ms.
 * @returns rentang inklusif dari 00.00.00.000 sampai 23.59.59.999. Tanpa efek samping.
 */
export function periodRange(kind: PeriodKind, anchor: number): Range {
  const [from, nextStart] = periodBounds(kind, anchor)
  return { from, to: nextStart - 1 }
}
