/** Dua konfirmasi sebelum menghapus semua data (DESIGN bagian 7). */
import { ConfirmDialog } from '@/components/confirm-dialog'
import { FORGOT_PIN_TEXT } from '@/constants/texts'
import type { useEraseData } from '@/features/kunci/use-erase-data'

/** Prop EraseConfirmDialogs: tahap konfirmasi dan aksinya. */
type EraseConfirmDialogsProps = {
  erase: ReturnType<typeof useEraseData>
}

/**
 * Menampilkan konfirmasi pertama, lalu kedua. "Batal" di tahap mana pun tidak menghapus apa pun.
 *
 * @param props `erase` hasil `useEraseData`.
 * @returns dua modal; paling banyak satu terbuka.
 */
export function EraseConfirmDialogs({ erase }: EraseConfirmDialogsProps) {
  return (
    <>
      <ConfirmDialog
        isVisible={erase.step === 'first'}
        title={FORGOT_PIN_TEXT.confirmTitle}
        message={FORGOT_PIN_TEXT.confirmMessage}
        confirmLabel={FORGOT_PIN_TEXT.confirmNext}
        safeLabel={FORGOT_PIN_TEXT.cancel}
        onConfirm={erase.proceed}
        onSafe={erase.cancel}
      />
      <ConfirmDialog
        isVisible={erase.step === 'final'}
        title={FORGOT_PIN_TEXT.finalTitle}
        message={FORGOT_PIN_TEXT.finalMessage}
        confirmLabel={FORGOT_PIN_TEXT.erase}
        safeLabel={FORGOT_PIN_TEXT.cancel}
        onConfirm={erase.confirm}
        onSafe={erase.cancel}
      />
    </>
  )
}
