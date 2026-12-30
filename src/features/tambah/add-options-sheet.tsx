/** Sheet pilihan tombol + (DESIGN L-06). */
// Diimpor per ikon: indeks paket memuat seluruh ikon ke dalam bundle.
import { CameraIcon } from 'phosphor-react-native/src/icons/Camera'
import { PencilSimpleIcon } from 'phosphor-react-native/src/icons/PencilSimple'

import { BottomSheet } from '@/components/bottom-sheet'
import { Button } from '@/components/button'
import { ADD_TEXT } from '@/constants/texts'
import { openScanCamera } from '@/features/scan/open-camera'
import { openTransactionForm } from '@/features/transaksi/open-transaction'

/** Prop AddOptionsSheet: status buka dan permintaan tutup. */
type AddOptionsSheetProps = {
  isVisible: boolean
  onClose: () => void
}

/**
 * Menampilkan pilihan "Scan nota" dan "Ketik"; "Ketik" paling dekat jempol.
 *
 * @param props `isVisible` terbuka atau tidak; `onClose` permintaan menutup.
 * @returns sheet bawah. Efek samping: memilih salah satu menutup sheet lalu membuka form
 *   transaksi atau kamera.
 */
export function AddOptionsSheet({ isVisible, onClose }: AddOptionsSheetProps) {
  /** Menutup sheet lalu membuka tujuan. Ketukan lagi selama menutup diabaikan agar tidak dobel. */
  const choose = (open: () => void) => {
    if (!isVisible) return
    onClose()
    open()
  }

  return (
    <BottomSheet isVisible={isVisible} onClose={onClose} closeLabel={ADD_TEXT.close}>
      <Button
        label={ADD_TEXT.scan}
        icon={CameraIcon}
        variant="secondary"
        size="large"
        onPress={() => choose(openScanCamera)}
      />
      <Button
        label={ADD_TEXT.type}
        icon={PencilSimpleIcon}
        size="large"
        onPress={() => choose(openTransactionForm)}
      />
    </BottomSheet>
  )
}
