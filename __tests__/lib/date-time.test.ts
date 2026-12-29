/** Test penulisan tanggal dan jam serta penggabungan hasil pemilih. */
import {
  formatDate,
  formatTime,
  withDate,
  withTime,
  getMillisecondsUntilNextDay,
} from '@/lib/date-time'

const NOW = new Date(2026, 11, 28, 0, 30).getTime()

it.each([
  [new Date(2026, 11, 28, 23, 59), 'Hari ini'],
  [new Date(2026, 11, 27, 0, 0), 'Kemarin'],
  [new Date(2026, 11, 21, 12, 0), 'Sen, 21 Des 2026'],
])('menulis %s sebagai "%s"', (date, expected) => {
  expect(formatDate(date.getTime(), NOW)).toBe(expected)
})

it('menulis jam bertitik dengan dua digit', () => {
  expect(formatTime(new Date(2026, 0, 1, 4, 5).getTime())).toBe('04.05')
})

it('mengganti tanggal tanpa mengubah jam, dan sebaliknya', () => {
  const base = new Date(2026, 11, 28, 14, 5, 33).getTime()

  expect(withDate(base, new Date(2026, 0, 2))).toBe(new Date(2026, 0, 2, 14, 5, 33).getTime())
  expect(withTime(base, new Date(2000, 0, 1, 9, 7, 50))).toBe(
    new Date(2026, 11, 28, 9, 7).getTime(),
  )
})

it.each([
  [new Date(2026, 11, 31, 23, 59, 59), 1000],
  [new Date(2026, 11, 29, 0, 0), 24 * 60 * 60 * 1000],
])('menghitung sisa waktu dari %s sampai tengah malam', (now, expected) => {
  expect(getMillisecondsUntilNextDay(now.getTime())).toBe(expected)
})
