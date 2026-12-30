/** Foto nota kecil yang membuka layar penuh saat diketuk (DESIGN L-07 dan L-08). */
import { useState } from 'react'
import { Image, Pressable } from 'react-native'

import { AppText } from '@/components/app-text'
import { PhotoViewer } from '@/components/photo-viewer'
import { PHOTO_TEXT } from '@/constants/texts'

/** Prop PhotoThumbnail: alamat foto, atau `null` bila filenya tidak ada. */
type PhotoThumbnailProps = {
  uri: string | null
}

/**
 * Menampilkan foto kecil, atau "Foto tidak ditemukan" bila tidak ada atau tidak bisa dibuka.
 *
 * @param props `uri` alamat foto.
 * @returns tombol foto beserta layar penuhnya, atau teks.
 */
export function PhotoThumbnail({ uri }: PhotoThumbnailProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isBroken, setIsBroken] = useState(false)

  if (!uri || isBroken) return <AppText tone="muted">{PHOTO_TEXT.missing}</AppText>

  return (
    <>
      <Pressable
        accessibilityRole="imagebutton"
        accessibilityLabel={PHOTO_TEXT.label}
        onPress={() => setIsOpen(true)}
      >
        <Image
          testID="photo-thumbnail"
          source={{ uri }}
          resizeMode="cover"
          onError={() => setIsBroken(true)}
          className="h-thumbnail w-thumbnail rounded-2xl bg-surface-muted"
        />
      </Pressable>
      {isOpen && <PhotoViewer uri={uri} onClose={() => setIsOpen(false)} />}
    </>
  )
}
