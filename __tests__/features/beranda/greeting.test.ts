/** Test waktu sapaan. */
import { getGreeting, getMillisecondsUntilNextGreeting } from '@/features/beranda/greeting'

/** Waktu lokal pada 29 Desember 2026. */
const at = (hour: number, minute = 0) => new Date(2026, 11, 29, hour, minute).getTime()

it.each([
  [0, 0, 'Selamat malam'],
  [3, 59, 'Selamat malam'],
  [4, 0, 'Selamat pagi'],
  [10, 59, 'Selamat pagi'],
  [11, 0, 'Selamat siang'],
  [14, 59, 'Selamat siang'],
  [15, 0, 'Selamat sore'],
  [17, 59, 'Selamat sore'],
  [18, 0, 'Selamat malam'],
  [23, 59, 'Selamat malam'],
])('jam %i.%i adalah %s', (hour, minute, greeting) => {
  expect(getGreeting(at(hour, minute))).toBe(greeting)
})

it.each([
  [at(10, 59), at(11)],
  [at(11), at(15)],
  [at(23), new Date(2026, 11, 30, 4).getTime()],
  [at(2), at(4)],
])('menghitung pergantian berikutnya dari %i', (now, next) => {
  expect(now + getMillisecondsUntilNextGreeting(now)).toBe(next)
})
