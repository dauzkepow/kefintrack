/** Modal konfirmasi aksi, biasa atau berbahaya (DESIGN bagian 5 dan 7). */
import { useContext } from 'react'
import { Modal, View } from 'react-native'

import { AppText } from '@/components/app-text'
import { Button } from '@/components/button'
import { CoveredContext } from '@/components/covered-context'
import { useReduceMotion } from '@/components/use-reduce-motion'

/** Prop ConfirmDialog: judul, dua tombol, dan status buka. */
type ConfirmDialogProps = {
  isVisible: boolean
  title: string
  message?: string
  confirmLabel: string
  confirmVariant?: 'danger' | 'primary'
  safeLabel: string
  onConfirm: () => void
  onSafe: () => void
}

/**
 * Menampilkan pertanyaan dengan tombol bertumpuk; tombol aman di bawah, dekat jempol.
 * Tombol kembali Android sama dengan tombol aman. Selama isi aplikasi tertutup kunci dialog
 * disembunyikan, karena Modal yang dibuka belakangan tampil di atas Modal kunci.
 *
 * @param props `isVisible`; `title` pertanyaan; `message` akibatnya, bila perlu;
 *   `confirmLabel`, `onConfirm` aksi utama (`confirmVariant` `primary` bila tidak merusak);
 *   `safeLabel`, `onSafe` batal.
 * @returns modal.
 */
export function ConfirmDialog({
  isVisible,
  title,
  message,
  confirmLabel,
  confirmVariant = 'danger',
  safeLabel,
  onConfirm,
  onSafe,
}: ConfirmDialogProps) {
  const isMotionReduced = useReduceMotion()
  const isCovered = useContext(CoveredContext)

  return (
    <Modal
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      visible={isVisible && !isCovered}
      animationType={isMotionReduced ? 'none' : 'fade'}
      onRequestClose={onSafe}
    >
      <View className="flex-1 justify-center bg-scrim px-4">
        <View accessibilityViewIsModal className="gap-3 rounded-2xl bg-surface p-4">
          <AppText variant="subtitle" accessibilityRole="header">
            {title}
          </AppText>
          {message && <AppText tone="muted">{message}</AppText>}
          <Button label={confirmLabel} variant={confirmVariant} onPress={onConfirm} />
          <Button label={safeLabel} variant="secondary" onPress={onSafe} />
        </View>
      </View>
    </Modal>
  )
}
