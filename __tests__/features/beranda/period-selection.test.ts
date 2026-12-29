/** Test label periode, geser periode, dan arah usapan. */
import { describePeriod, getSwipeStep, shiftAnchor } from '@/features/beranda/period-selection'
import { periodRange, type PeriodKind } from '@/lib/period'

const NOW = new Date(2026, 11, 29, 10).getTime()

/** Rentang periode yang memuat tanggal tertentu. */
function rangeOf(kind: PeriodKind, year: number, month: number, day: number) {
  return periodRange(kind, new Date(year, month, day).getTime())
}

it.each([
  ['day', rangeOf('day', 2026, 11, 29), 'Hari ini'],
  ['day', rangeOf('day', 2026, 11, 28), 'Kemarin'],
  ['day', rangeOf('day', 2026, 11, 21), 'Sen, 21 Des 2026'],
  ['week', rangeOf('week', 2026, 11, 16), '14 Des – 20 Des 2026'],
  ['week', rangeOf('week', 2026, 11, 29), '28 Des 2026 – 3 Jan 2027'],
  ['month', rangeOf('month', 2026, 11, 29), 'Desember 2026'],
  ['year', rangeOf('year', 2026, 11, 29), '2026'],
] as const)('menulis label %s: %#', (kind, range, label) => {
  expect(describePeriod(kind, range, NOW)).toBe(label)
})

it('menggeser melewati batas tahun ke awal periode tetangga', () => {
  const january = rangeOf('month', 2026, 0, 15)

  expect(shiftAnchor('month', january, { step: -1, now: NOW })).toBe(
    new Date(2025, 11, 1).getTime(),
  )
  expect(shiftAnchor('month', january, { step: 1, now: NOW })).toBe(new Date(2026, 1, 1).getTime())
})

it('mengembalikan null saat kembali ke periode berjalan, tetapi tidak untuk yang akan datang', () => {
  const november = rangeOf('month', 2026, 10, 1)
  const december = rangeOf('month', 2026, 11, 1)

  expect(shiftAnchor('month', november, { step: 1, now: NOW })).toBeNull()
  expect(shiftAnchor('month', december, { step: 1, now: NOW })).toBe(new Date(2027, 0, 1).getTime())
})

it.each([
  [80, 0, -1],
  [-80, 10, 1],
  [47, 0, null],
  [0, 0, null],
  [80, 60, null],
  [10, 200, null],
])('usapan dx %d dy %d menghasilkan %s', (dx, dy, step) => {
  expect(getSwipeStep(dx, dy)).toBe(step)
})
