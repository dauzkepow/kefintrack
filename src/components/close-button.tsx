/** Tombol tutup di kiri atas layar gelap: kamera dan foto layar penuh (DESIGN L-10). */
import { XIcon } from 'phosphor-react-native/src/icons/X'
import { Pressable } from 'react-native'

import colors from '@/constants/colors'
import { ICON_SIZE } from '@/constants/layout'
import { PHOTO_TEXT } from '@/constants/texts'

/** Prop CloseButton: aksi tutup. */
type CloseButtonProps = {
  onPress: () => void
}

/**
 * Menampilkan tombol silang 48 dp yang menempel di kiri atas induknya.
 *
 * @param props `onPress` dipanggil saat diketuk.
 * @returns elemen tombol.
 */
export function CloseButton({ onPress }: CloseButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={PHOTO_TEXT.close}
      onPress={onPress}
      className="absolute left-4 top-4 h-12 w-12 items-center justify-center rounded-full bg-text active:bg-primary-pressed"
    >
      <XIcon size={ICON_SIZE.button} color={colors.surface.DEFAULT} />
    </Pressable>
  )
}
