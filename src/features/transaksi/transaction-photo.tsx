/** Kartu foto nota di layar detail (DESIGN L-08). */
import { useState } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/app-text'
import { PhotoThumbnail } from '@/components/photo-thumbnail'
import { PHOTO_TEXT } from '@/constants/texts'
import { findPhoto } from '@/services/photos'

/** Prop TransactionPhoto: nama file foto transaksi. */
type TransactionPhotoProps = {
  photoFile: string
}

/**
 * Menampilkan foto nota tersimpan.
 *
 * @param props `photoFile` nama file dari database.
 * @returns kartu berisi foto, atau keterangan bahwa fotonya tidak ditemukan. Efek samping:
 *   memeriksa file.
 */
export function TransactionPhoto({ photoFile }: TransactionPhotoProps) {
  // Sekali saja: saat transaksi dihapus, fotonya hilang sebelum layar sempat tertutup.
  const [uri] = useState(() => findPhoto(photoFile))

  return (
    <View className="gap-2 rounded-2xl bg-surface p-4">
      <AppText variant="caption" tone="muted">
        {PHOTO_TEXT.label}
      </AppText>
      <PhotoThumbnail uri={uri} />
    </View>
  )
}
