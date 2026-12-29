/** Aturan kapan aplikasi terkunci setelah ditinggal (PRD F-03.2). */

/** Ditinggal selama ini atau lebih membuat aplikasi terkunci. */
export const LOCK_AFTER_MS = 60_000

/** Satu titik waktu menurut jam HP (`wall`) dan jam monoton (`monotonic`), dalam ms. */
export type TimeMark = { wall: number; monotonic: number }

/**
 * Memutuskan apakah aplikasi harus terkunci. Dua jam dipakai karena masing-masing punya
 * celah: jam monoton berhenti saat HP tidur, dan jam HP bisa diubah. Jam HP yang mundur
 * dianggap dimanipulasi.
 *
 * @param left saat aplikasi ditinggalkan.
 * @param returned saat aplikasi kembali ke depan.
 * @returns `true` bila harus terkunci. Tanpa efek samping.
 */
export function isAwayTooLong(left: TimeMark, returned: TimeMark): boolean {
  const wallElapsed = returned.wall - left.wall
  return (
    wallElapsed < 0 ||
    wallElapsed >= LOCK_AFTER_MS ||
    returned.monotonic - left.monotonic >= LOCK_AFTER_MS
  )
}
