/** Waktu sapaan menurut jam HP (DESIGN L-04). Fungsi murni. */
import { GREETING_TEXT } from '@/constants/texts'

/** Jam mulai tiap sapaan, berurutan; sebelum jam pertama masih malam. */
const GREETING_STARTS = [
  { hour: 4, text: GREETING_TEXT.morning },
  { hour: 11, text: GREETING_TEXT.midday },
  { hour: 15, text: GREETING_TEXT.afternoon },
  { hour: 18, text: GREETING_TEXT.evening },
] as const

/**
 * Memilih sapaan untuk suatu waktu.
 *
 * @param now epoch ms.
 * @returns "Selamat pagi", "siang", "sore", atau "malam".
 */
export function getGreeting(now: number): string {
  const hour = new Date(now).getHours()
  const current = GREETING_STARTS.findLast((start) => hour >= start.hour)
  return current?.text ?? GREETING_TEXT.evening
}

/**
 * Menghitung jarak ke pergantian sapaan berikutnya.
 *
 * @param now epoch ms.
 * @returns milidetik, selalu di atas 0.
 */
export function getMillisecondsUntilNextGreeting(now: number): number {
  const next = new Date(now)
  const hour = next.getHours()
  const upcoming = GREETING_STARTS.find((start) => start.hour > hour)
  // Lewat jam 18 pergantian berikutnya adalah pagi besok; `setHours` 24+ pindah hari.
  next.setHours(upcoming?.hour ?? 24 + GREETING_STARTS[0].hour, 0, 0, 0)
  return next.getTime() - now
}
