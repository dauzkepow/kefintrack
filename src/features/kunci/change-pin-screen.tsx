/** Ganti PIN (PRD F-03.8): PIN lama, lalu layar Buat PIN (DESIGN L-01). */
import { useRef, useState, type ReactNode } from 'react'

import { ScreenHeader } from '@/components/screen-header'
import { PIN_TEXT } from '@/constants/texts'
import { CreatePinScreen } from '@/features/kunci/create-pin-screen'
import { PinPadScreen } from '@/features/kunci/pin-pad-screen'
import { usePinCheck } from '@/features/kunci/use-pin-check'

/** Prop ChangePinScreen: dipanggil saat selesai atau dibatalkan. */
type ChangePinScreenProps = {
  onClose: () => void
}

/** Prop OldPinStep: kepala layar dan aksi bila PIN lama benar. */
type OldPinStepProps = {
  header: ReactNode
  onCorrect: () => void
}

/**
 * Meminta PIN lama, dengan pembatasan percobaan yang sama dengan layar kunci.
 *
 * @param props `header` kepala layar; `onCorrect` PIN lama benar.
 * @returns layar PIN.
 */
function OldPinStep({ header, onCorrect }: OldPinStepProps) {
  const { status, submit } = usePinCheck(onCorrect)

  return <PinPadScreen title={PIN_TEXT.enterOld} header={header} onComplete={submit} {...status} />
}

/**
 * Mengganti PIN. PIN lama tetap berlaku sampai PIN baru tersimpan.
 *
 * @param props `onClose` dipanggil setelah tersimpan atau saat tombol kembali diketuk.
 * @returns layar PIN lama, lalu layar Buat PIN.
 */
export function ChangePinScreen({ onClose }: ChangePinScreenProps) {
  const [isVerified, setIsVerified] = useState(false)
  const isClosed = useRef(false)

  /** Menutup layar sekali saja: "Kembali" dan PIN tersimpan bisa terjadi berdekatan. */
  const close = () => {
    if (isClosed.current) return
    isClosed.current = true
    onClose()
  }
  const header = <ScreenHeader title={PIN_TEXT.change} backLabel={PIN_TEXT.back} onBack={close} />

  if (isVerified) return <CreatePinScreen header={header} onCreated={close} />
  return <OldPinStep header={header} onCorrect={() => setIsVerified(true)} />
}
