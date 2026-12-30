/** Layar gelap selama izin kamera dibaca atau dialognya terbuka. */
import { StatusBar } from 'expo-status-bar'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { CloseButton } from '@/features/scan/close-button'

/** Prop CameraChecking: aksi tutup. */
type CameraCheckingProps = {
  onClose: () => void
}

/**
 * Menampilkan latar gelap dengan jalan keluar, agar layar tidak pernah buntu.
 *
 * @param props `onClose` menutup layar.
 * @returns tampilan satu layar penuh.
 */
export function CameraChecking({ onClose }: CameraCheckingProps) {
  const insets = useSafeAreaInsets()

  return (
    <View className="flex-1 bg-text" style={{ paddingTop: insets.top }}>
      <StatusBar style="light" />
      <View className="flex-1">
        <CloseButton onPress={onClose} />
      </View>
    </View>
  )
}
