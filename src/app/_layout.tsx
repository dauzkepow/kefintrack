/** Layout akar expo-router: gaya global, status bar, dan kerangka navigasi. */
import '@/global.css'

import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'

import colors from '@/constants/colors'

/**
 * Menyusun navigasi tumpuk tanpa kepala bawaan. Ikon status bar dibuat gelap
 * karena latar aplikasi selalu terang (mode gelap belum ada).
 *
 * @returns status bar dan navigator tumpuk berisi layar di `src/app/`.
 */
export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
    </>
  )
}
