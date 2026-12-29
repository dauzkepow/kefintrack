/** Layout akar expo-router: gaya global, status bar, dan kerangka navigasi. */
import '@/global.css'

import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'

import { ToastProvider } from '@/components/toast'
import colors from '@/constants/colors'
import { DatabaseGate } from '@/features/database/database-gate'
import { LockGate } from '@/features/kunci/lock-gate'

/**
 * Menyusun navigasi tumpuk tanpa kepala bawaan, di belakang gerbang database dan kunci.
 * Semua layar berada di dalam gerbang kunci, sehingga tautan `kefintrack://` tidak melewatinya.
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
          <LockGate>
            <Stack
              screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}
            />
          </LockGate>
        </ToastProvider>
      </DatabaseGate>
    </>
  )
}
