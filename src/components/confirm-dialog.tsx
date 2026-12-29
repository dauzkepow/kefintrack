/** Modal konfirmasi aksi berbahaya (DESIGN bagian 5 dan 7). */
import { Modal, View } from 'react-native'

import { AppText } from '@/components/app-text'
import { Button } from '@/components/button'
import { useReduceMotion } from '@/components/use-reduce-motion'

/** Prop ConfirmDialog: judul, dua tombol, dan status buka. */
type ConfirmDialogProps = {
  isVisible: boolean
  title: string
  message?: string
  dangerLabel: string
  safeLabel: string
  onDanger: () => void
  onSafe: () => void
}

/**
 * Menampilkan pertanyaan dengan tombol bertumpuk; tombol aman di bawah, dekat jempol.
 * Tombol kembali Android sama dengan tombol aman.
 *
 * @param props `isVisible`; `title` pertanyaan; `message` akibatnya, bila perlu;
 *   `dangerLabel`, `onDanger` aksi berbahaya; `safeLabel`, `onSafe` batal.
 * @returns modal.
 */
export function ConfirmDialog({
  isVisible,
  title,
  message,
  dangerLabel,
  safeLabel,
  onDanger,
  onSafe,
}: ConfirmDialogProps) {
  const isMotionReduced = useReduceMotion()

  return (
    <Modal
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      visible={isVisible}
      animationType={isMotionReduced ? 'none' : 'fade'}
      onRequestClose={onSafe}
    >
      <View className="flex-1 justify-center bg-scrim px-4">
        <View accessibilityViewIsModal className="gap-3 rounded-2xl bg-surface p-4">
          <AppText variant="subtitle" accessibilityRole="header">
            {title}
          </AppText>
          {message && <AppText tone="muted">{message}</AppText>}
          <Button label={dangerLabel} variant="danger" onPress={onDanger} />
          <Button label={safeLabel} variant="secondary" onPress={onSafe} />
        </View>
      </View>
    </Modal>
  )
}
