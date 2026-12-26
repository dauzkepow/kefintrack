/** Layout akar expo-router: kerangka navigasi untuk semua layar. */
import { Stack } from 'expo-router'

/**
 * Menyusun navigasi tumpuk tanpa kepala bawaan.
 *
 * @returns navigator tumpuk berisi layar di `src/app/`.
 */
export default function RootLayout() {
  return <Stack screenOptions={{ headerShown: false }} />
}
