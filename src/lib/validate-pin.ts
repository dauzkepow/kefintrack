/** Aturan bentuk PIN (PRD F-03: tepat 6 angka). */
import type { ErrorCode } from '@/lib/errors'

/** Jumlah angka PIN; dipakai juga oleh titik PIN di layar. */
export const PIN_LENGTH = 6

const PIN_PATTERN = new RegExp(`^[0-9]{${PIN_LENGTH}}$`)

/**
 * Memeriksa bentuk PIN. Tombol angka aplikasi tidak bisa menghasilkan bentuk lain,
 * jadi pelanggaran berarti bug dan tidak punya teks khusus.
 *
 * @param pin isian PIN.
 * @returns `null` bila tepat 6 angka, atau `UNKNOWN`. Tanpa efek samping.
 */
export function validatePin(pin: string): ErrorCode | null {
  return PIN_PATTERN.test(pin) ? null : 'UNKNOWN'
}
