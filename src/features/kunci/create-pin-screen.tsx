/** Layar Buat PIN (DESIGN L-01, PRD F-03.1). */
import { useState, type ReactNode } from 'react'

import { useToast } from '@/components/toast'
import { PIN_TEXT } from '@/constants/texts'
import { getDatabase } from '@/db/client'
import { PinPadScreen } from '@/features/kunci/pin-pad-screen'
import { toErrorCode } from '@/lib/errors'
import { saveNewPin } from '@/services/auth'

/** Prop CreatePinScreen: dipanggil setelah PIN tersimpan, dan kepala layar bila ada. */
type CreatePinScreenProps = {
  onCreated: () => void
  header?: ReactNode
}

/**
 * Meminta PIN dua kali, lalu menyimpannya.
 *
 * @param props `onCreated` dipanggil setelah tersimpan; `header` di atas logo.
 * @returns layar PIN. Efek samping: menyimpan PIN dan menampilkan toast.
 */
export function CreatePinScreen({ onCreated, header }: CreatePinScreenProps) {
  const [firstPin, setFirstPin] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string>()
  const [isSaving, setIsSaving] = useState(false)
  const showToast = useToast()

  /** Kembali ke langkah pertama dengan pesan penyebabnya. */
  const restart = (message: string) => {
    setFirstPin(null)
    setErrorMessage(message)
  }

  /** Menerima PIN lengkap: mengingat isian pertama, atau mencocokkan lalu menyimpan. */
  const submit = async (pin: string) => {
    if (firstPin === null) {
      setFirstPin(pin)
      setErrorMessage(undefined)
      return
    }
    if (pin !== firstPin) return restart(PIN_TEXT.mismatch)

    setIsSaving(true)
    try {
      await saveNewPin(getDatabase(), pin)
      showToast(PIN_TEXT.saved)
      onCreated()
    } catch (error) {
      console.warn(toErrorCode(error))
      setIsSaving(false)
      restart(PIN_TEXT.saveFailed)
    }
  }

  return (
    <PinPadScreen
      title={firstPin === null ? PIN_TEXT.create : PIN_TEXT.repeat}
      message={isSaving ? PIN_TEXT.saving : errorMessage}
      isError={!isSaving}
      isDisabled={isSaving}
      header={header}
      onComplete={submit}
    />
  )
}
