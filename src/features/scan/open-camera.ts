/** Alamat layar kamera scan nota. */
import { router } from 'expo-router'

/**
 * Membuka kamera. `navigate`, bukan `push`, agar ketuk ganda tidak menumpuk dua layar.
 *
 * @returns tanpa nilai. Efek samping: navigasi.
 */
export function openScanCamera(): void {
  router.navigate('/kamera')
}
