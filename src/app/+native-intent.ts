/** Kait expo-router untuk tautan dari luar aplikasi; aturannya di `lib/system-path`. */
import { resolveSystemPath } from '@/lib/system-path'

/**
 * Dipanggil expo-router sebelum membuka tautan.
 *
 * @param event `path` tautan; `initial` `true` bila tautan itu yang membuka aplikasi.
 * @returns tujuan, atau kosong agar tautan diabaikan. Tanpa efek samping.
 */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }): string {
  return resolveSystemPath(path, initial)
}
