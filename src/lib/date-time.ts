/** Penulisan tanggal dan jam (DESIGN bagian 2.5) serta penggabungan hasil pemilih. */
import { DATE_TEXT } from '@/constants/texts'

/**
 * Menulis angka dua digit.
 * Parameter: `value` bilangan 0 sampai 99.
 * Kembali: teks berawalan nol bila perlu.
 */
function padTwo(value: number): string {
  return String(value).padStart(2, '0')
}

/**
 * Menulis tanggal relatif terhadap hari ini, menurut zona waktu HP.
 * Parameter: `time` waktu yang ditulis; `now` waktu sekarang, keduanya epoch ms.
 * Kembali: "Hari ini", "Kemarin", atau misalnya "Sen, 21 Des 2026".
 */
export function formatDate(time: number, now: number): string {
  const date = new Date(time)
  const day = new Date(now)
  if (date.toDateString() === day.toDateString()) return DATE_TEXT.today
  // Dikurangi lewat kalender, bukan 24 jam, agar tetap benar saat pergantian jam musim.
  day.setDate(day.getDate() - 1)
  if (date.toDateString() === day.toDateString()) return DATE_TEXT.yesterday
  const weekday = DATE_TEXT.weekdays[date.getDay()]
  const month = DATE_TEXT.months[date.getMonth()]
  return `${weekday}, ${date.getDate()} ${month} ${date.getFullYear()}`
}

/**
 * Menghitung sisa waktu sampai tengah malam berikutnya menurut zona waktu HP.
 * Parameter: `now` epoch ms.
 * Kembali: milidetik, selalu lebih dari 0.
 */
export function getMillisecondsUntilNextDay(now: number): number {
  // Jam 24 dibaca kalender sebagai 00.00 besok, juga di akhir bulan dan tahun.
  return new Date(now).setHours(24, 0, 0, 0) - now
}

/**
 * Menulis jam 24 jam bertitik.
 * Parameter: `time` epoch ms.
 * Kembali: misalnya "14.05".
 */
export function formatTime(time: number): string {
  const date = new Date(time)
  return `${padTwo(date.getHours())}.${padTwo(date.getMinutes())}`
}

/**
 * Mengganti tanggalnya saja; jam tetap.
 * Parameter: `time` epoch ms lama; `picked` tanggal dari pemilih.
 * Kembali: epoch ms baru.
 */
export function withDate(time: number, picked: Date): number {
  return new Date(time).setFullYear(picked.getFullYear(), picked.getMonth(), picked.getDate())
}

/**
 * Mengganti jam dan menitnya saja; tanggal tetap, detik dinolkan.
 * Parameter: `time` epoch ms lama; `picked` jam dari pemilih.
 * Kembali: epoch ms baru.
 */
export function withTime(time: number, picked: Date): number {
  return new Date(time).setHours(picked.getHours(), picked.getMinutes(), 0, 0)
}
