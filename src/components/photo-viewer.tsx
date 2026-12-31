/** Foto nota layar penuh yang bisa dicubit (DESIGN L-08). */
import { useContext } from 'react'
import { Animated, Modal, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { CloseButton } from '@/components/close-button'
import { CoveredContext } from '@/components/covered-context'
import { usePinchZoom } from '@/components/use-pinch-zoom'
import { useReduceMotion } from '@/components/use-reduce-motion'
import { PHOTO_TEXT } from '@/constants/texts'

const FILL = { width: '100%', height: '100%' } as const

/** Prop PhotoViewer: alamat foto dan aksi tutup. */
type PhotoViewerProps = {
  uri: string
  onClose: () => void
}

/**
 * Foto seukuran area yang bisa diperbesar. Dipisah agar perbesaran kembali ke awal setiap kali
 * layar penuh dibuka lagi.
 *
 * @param props `uri` alamat foto.
 * @returns area sentuh berisi foto.
 */
function ZoomableImage({ uri }: Pick<PhotoViewerProps, 'uri'>) {
  const { panHandlers, onLayout, style } = usePinchZoom()

  return (
    <View
      testID="zoom-area"
      className="flex-1 overflow-hidden"
      onLayout={onLayout}
      {...panHandlers}
    >
      <Animated.Image
        accessibilityLabel={PHOTO_TEXT.label}
        source={{ uri }}
        resizeMode="contain"
        style={[FILL, style]}
      />
    </View>
  )
}

/**
 * Menampilkan foto di layar gelap dengan tombol tutup; tombol kembali Android juga menutup.
 * Disembunyikan selama aplikasi terkunci, karena Modal ini akan tampil di atas Modal kunci.
 *
 * @param props `uri` alamat foto; `onClose` menutup.
 * @returns modal.
 */
export function PhotoViewer({ uri, onClose }: PhotoViewerProps) {
  const insets = useSafeAreaInsets()
  const isCovered = useContext(CoveredContext)
  const isMotionReduced = useReduceMotion()

  return (
    <Modal
      statusBarTranslucent
      navigationBarTranslucent
      visible={!isCovered}
      animationType={isMotionReduced ? 'none' : 'fade'}
      onRequestClose={onClose}
    >
      <View
        className="flex-1 bg-text"
        style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
      >
        <View className="flex-1">
          <ZoomableImage uri={uri} />
          {/* Sesudah foto, agar tombol tetap di atasnya saat diperbesar. */}
          <CloseButton onPress={onClose} />
        </View>
      </View>
    </Modal>
  )
}
