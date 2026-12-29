/** Fungsi murni pilihan periode Beranda: label, geser periode, dan arah usapan. */
import { DATE_TEXT } from '@/constants/texts'
import { PERIOD_SWIPE_DISTANCE } from '@/constants/layout'
import { formatDate } from '@/lib/date-time'
import { periodRange, type PeriodKind } from '@/lib/period'
import type { Range } from '@/lib/range'

/** Arah geser periode: -1 sebelumnya, 1 berikutnya. */
export type PeriodStep = -1 | 1

// Usapan harus jelas mendatar agar gulir ke atas atau ke bawah tidak mengganti periode.
const HORIZONTAL_DOMINANCE = 2

/**
 * Menulis tanggal pendek untuk rentang minggu.
 *
 * @param date tanggal yang ditulis.
 * @returns misalnya "3 Jan". Tanpa efek samping.
 */
function formatDayMonth(date: Date): string {
  return `${date.getDate()} ${DATE_TEXT.months[date.getMonth()]}`
}

/**
 * Menulis rentang satu minggu; tahun awal hanya ditulis bila berbeda dari tahun akhir.
 *
 * @param range rentang minggu.
 * @returns misalnya "28 Des 2026 – 3 Jan 2027". Tanpa efek samping.
 */
function formatWeek({ from, to }: Range): string {
  const first = new Date(from)
  const last = new Date(to)
  const firstYear = first.getFullYear() === last.getFullYear() ? '' : ` ${first.getFullYear()}`
  return `${formatDayMonth(first)}${firstYear} – ${formatDayMonth(last)} ${last.getFullYear()}`
}

/**
 * Menulis nama periode yang sedang tampil.
 *
 * @param kind jenis periode.
 * @param range rentang periode itu.
 * @param now waktu sekarang, epoch ms, untuk "Hari ini" dan "Kemarin".
 * @returns misalnya "Desember 2026" atau "2026". Tanpa efek samping.
 */
export function describePeriod(kind: PeriodKind, range: Range, now: number): string {
  const start = new Date(range.from)
  switch (kind) {
    case 'day':
      return formatDate(range.from, now)
    case 'week':
      return formatWeek(range)
    case 'month':
      return `${DATE_TEXT.fullMonths[start.getMonth()]} ${start.getFullYear()}`
    case 'year':
      return String(start.getFullYear())
  }
}

/**
 * Menentukan jangkar periode tetangga.
 *
 * @param kind jenis periode.
 * @param range rentang yang sedang tampil.
 * @param options `step` arah geser; `now` waktu sekarang, epoch ms.
 * @returns awal periode tujuan, atau `null` bila tujuannya periode berjalan, supaya tampilan
 *   kembali mengikuti jam (misalnya pindah sendiri saat bulan berganti). Tanpa efek samping.
 */
export function shiftAnchor(
  kind: PeriodKind,
  range: Range,
  { step, now }: { step: PeriodStep; now: number },
): number | null {
  const target = periodRange(kind, step < 0 ? range.from - 1 : range.to + 1)
  return target.from === periodRange(kind, now).from ? null : target.from
}

/**
 * Mengubah usapan menjadi arah geser: ke kanan membuka periode sebelumnya.
 *
 * @param dx jarak mendatar usapan dalam dp.
 * @param dy jarak tegak usapan dalam dp.
 * @returns arah geser, atau `null` bila usapannya pendek atau miring. Tanpa efek samping.
 */
export function getSwipeStep(dx: number, dy: number): PeriodStep | null {
  const isHorizontal = Math.abs(dx) > Math.abs(dy) * HORIZONTAL_DOMINANCE
  if (!isHorizontal || Math.abs(dx) < PERIOD_SWIPE_DISTANCE) return null
  return dx > 0 ? -1 : 1
}
