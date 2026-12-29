/** Test batas periode. Waktu dibuat dengan zona waktu komputer, sama seperti di HP. */
import { periodRange, type PeriodKind } from '@/lib/period'

/** Epoch ms waktu lokal; `month` dimulai dari 1 agar mudah dibaca. */
const at = (
  year: number,
  month: number,
  day: number,
  ...time: [number?, number?, number?, number?]
) => {
  const [hours = 0, minutes = 0, seconds = 0, ms = 0] = time
  return new Date(year, month - 1, day, hours, minutes, seconds, ms).getTime()
}

/** Rentang dari tengah malam `first` sampai akhir hari `last`. */
const days = (first: [number, number, number], last: [number, number, number]) => ({
  from: at(...first),
  to: at(...last, 23, 59, 59, 999),
})

it.each<[string, PeriodKind, number, ReturnType<typeof days>]>([
  ['hari, tepat tengah malam', 'day', at(2026, 3, 10), days([2026, 3, 10], [2026, 3, 10])],
  ['hari, 1 ms sebelum tengah malam', 'day', at(2026, 3, 10) - 1, days([2026, 3, 9], [2026, 3, 9])],
  ['minggu, Senin 00.00', 'week', at(2026, 12, 21), days([2026, 12, 21], [2026, 12, 27])],
  ['minggu, Minggu 23.59', 'week', at(2026, 12, 27, 23, 59), days([2026, 12, 21], [2026, 12, 27])],
  ['minggu, Rabu', 'week', at(2026, 12, 23, 12), days([2026, 12, 21], [2026, 12, 27])],
  ['minggu lintas bulan', 'week', at(2026, 10, 1), days([2026, 9, 28], [2026, 10, 4])],
  ['minggu lintas tahun', 'week', at(2027, 1, 1), days([2026, 12, 28], [2027, 1, 3])],
  ['bulan 31 hari', 'month', at(2026, 1, 31, 23, 59), days([2026, 1, 1], [2026, 1, 31])],
  ['bulan 30 hari', 'month', at(2026, 4, 1), days([2026, 4, 1], [2026, 4, 30])],
  ['Februari biasa', 'month', at(2026, 2, 15), days([2026, 2, 1], [2026, 2, 28])],
  ['Februari kabisat', 'month', at(2028, 2, 29), days([2028, 2, 1], [2028, 2, 29])],
  ['Desember', 'month', at(2026, 12, 31, 23, 59), days([2026, 12, 1], [2026, 12, 31])],
  ['tahun, awal', 'year', at(2026, 1, 1), days([2026, 1, 1], [2026, 12, 31])],
  ['tahun, akhir', 'year', at(2026, 12, 31, 23, 59), days([2026, 1, 1], [2026, 12, 31])],
])('%s', (_case, kind, anchor, expected) => {
  expect(periodRange(kind, anchor)).toEqual(expected)
})

it.each<PeriodKind>(['day', 'week', 'month', 'year'])(
  'periode %s bersambung tanpa celah ke periode sebelum dan sesudahnya',
  (kind) => {
    const current = periodRange(kind, at(2026, 3, 1, 12))

    expect(periodRange(kind, current.from - 1).to).toBe(current.from - 1)
    expect(periodRange(kind, current.to + 1).from).toBe(current.to + 1)
  },
)
