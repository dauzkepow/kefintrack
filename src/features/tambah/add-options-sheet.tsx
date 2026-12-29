/** Sheet pilihan tombol + (DESIGN L-06). "Scan nota" belum berfungsi. */
// Diimpor per ikon: indeks paket memuat seluruh ikon ke dalam bundle.
import { CameraIcon } from 'phosphor-react-native/src/icons/Camera'
import { PencilSimpleIcon } from 'phosphor-react-native/src/icons/PencilSimple'

import { BottomSheet } from '@/components/bottom-sheet'
import { Button } from '@/components/button'
import { ADD_TEXT } from '@/constants/texts'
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
 * @returns sheet bawah. Efek samping: "Ketik" menutup sheet lalu membuka form transaksi.
 */
export function AddOptionsSheet({ isVisible, onClose }: AddOptionsSheetProps) {
  /** Membuka form. Ketukan lagi selama sheet menutup diabaikan agar form tidak dobel. */
  const openForm = () => {
    if (!isVisible) return
    onClose()
    openTransactionForm()
  }

  return (
    <BottomSheet isVisible={isVisible} onClose={onClose} closeLabel={ADD_TEXT.close}>
      <Button label={ADD_TEXT.scan} icon={CameraIcon} variant="secondary" size="large" />
      <Button label={ADD_TEXT.type} icon={PencilSimpleIcon} size="large" onPress={openForm} />
    </BottomSheet>
  )
}
