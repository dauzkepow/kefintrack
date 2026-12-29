/** Toast berhasil: tampil sebentar di atas menu bawah dan dibacakan pembaca layar. */
import { CheckCircleIcon } from 'phosphor-react-native/src/icons/CheckCircle'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { AccessibilityInfo, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText } from '@/components/app-text'
import colors from '@/constants/colors'
import { ICON_SIZE, TOAST_BOTTOM_OFFSET, TOAST_DURATION } from '@/constants/layout'

/** Fungsi penampil toast. */
type ShowToast = (message: string) => void

const ToastContext = createContext<ShowToast | null>(null)

/** Prop ToastProvider: isi aplikasi yang boleh memunculkan toast. */
type ToastProviderProps = {
  children: ReactNode
}

/** Prop ToastView: pesan yang tampil. */
type ToastViewProps = {
  message: string
}

/**
 * Kotak toast di bagian bawah layar; tidak menghalangi sentuhan.
 *
 * @param props `message` teks.
 * @returns lapisan toast.
 */
function ToastView({ message }: ToastViewProps) {
  const insets = useSafeAreaInsets()

  return (
    <View
      pointerEvents="none"
      className="absolute inset-x-4"
      style={{ bottom: insets.bottom + TOAST_BOTTOM_OFFSET }}
    >
      <View className="flex-row items-center gap-2 rounded-xl bg-success-soft p-4">
        <CheckCircleIcon size={ICON_SIZE.button} color={colors.success.DEFAULT} />
        <View className="flex-1">
          <AppText tone="success">{message}</AppText>
        </View>
      </View>
    </View>
  )
}

/**
 * Menyediakan `useToast` untuk isinya dan menampilkan satu toast selama 3 detik. Toast
 * baru menggantikan yang lama.
 *
 * @param props `children` isi aplikasi.
 * @returns isi aplikasi beserta toast.
 */
export function ToastProvider({ children }: ToastProviderProps) {
  // Objek baru tiap panggilan, agar pesan yang sama mengulang hitungan 3 detik.
  const [toast, setToast] = useState<{ message: string } | null>(null)

  const showToast = useCallback((message: string) => {
    AccessibilityInfo.announceForAccessibility(message)
    setToast({ message })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), TOAST_DURATION)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <ToastContext value={showToast}>
      {children}
      {toast && <ToastView message={toast.message} />}
    </ToastContext>
  )
}

/**
 * Mengambil penampil toast.
 *
 * @returns fungsi penampil toast.
 * @throws `Error` bila dipakai di luar `ToastProvider`, agar toast tidak hilang diam-diam.
 */
export function useToast(): ShowToast {
  const showToast = useContext(ToastContext)
  if (!showToast) throw new Error('useToast harus dipakai di dalam ToastProvider')
  return showToast
}
