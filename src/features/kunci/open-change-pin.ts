/** Navigasi ke layar ganti PIN. */
import { router } from 'expo-router'

/**
 * Membuka layar ganti PIN.
 *
 * @returns tidak ada; efek samping: menambah layar di tumpukan navigasi.
 */
export function openChangePin(): void {
  router.push('/ganti-pin')
}
