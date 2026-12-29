/** Layar Buat PIN (DESIGN L-01, PRD F-03.1). */
import { useEffect, useRef, useState, type ReactNode } from 'react'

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
 * Melaporkan apakah komponen masih terpasang, untuk hasil yang datang setelah layar ditutup.
 *
 * @returns rujukan bernilai `false` setelah dilepas. Tanpa efek samping lain.
 */
function useIsMounted() {
  const isMounted = useRef(true)
  useEffect(() => {
    isMounted.current = true
    return () => {
      isMounted.current = false
    }
  }, [])
  return isMounted
}

/**
 * Meminta PIN dua kali, lalu menyimpannya.
 *
 * @param props `onCreated` dipanggil setelah tersimpan, kecuali layar sudah ditutup;
 *   `header` di atas logo.
 * @returns layar PIN. Efek samping: menyimpan PIN dan menampilkan toast.
 */
export function CreatePinScreen({ onCreated, header }: CreatePinScreenProps) {
  const [firstPin, setFirstPin] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string>()
  const [isSaving, setIsSaving] = useState(false)
  const showToast = useToast()
  const isMounted = useIsMounted()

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
      // Layar bisa ditutup atau terkunci selagi menyimpan; hasilnya tidak boleh menutup
      // layar lain atau membuka kunci.
      if (isMounted.current) onCreated()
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
