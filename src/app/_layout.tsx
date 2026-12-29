/** Layout akar expo-router: gaya global, status bar, dan kerangka navigasi. */
import '@/global.css'

import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'

import { ToastProvider } from '@/components/toast'
import colors from '@/constants/colors'
import { DatabaseGate } from '@/features/database/database-gate'

/**
 * Menyusun navigasi tumpuk tanpa kepala bawaan, di belakang gerbang database.
 * Ikon status bar dibuat gelap karena latar aplikasi selalu terang (mode gelap belum ada).
 *
 * @returns status bar dan navigator tumpuk berisi layar di `src/app/`.
 */
export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <DatabaseGate>
        {/* Di luar navigator agar toast tetap tampil setelah layar form ditutup. */}
        <ToastProvider>
          <Stack
            screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}
          />
        </ToastProvider>
      </DatabaseGate>
    </>
  )
}
