/** Verifikasi pemilik HP sebelum membuat PIN baru karena data PIN hilang (SECURITY F3-01). */
import { useState } from 'react'

import { PIN_TEXT } from '@/constants/texts'
import { authorizePinRecovery } from '@/services/auth'

/**
 * Meminta biometrik atau kunci layar HP.
 *
 * @param onAuthorized dipanggil hanya bila lolos.
 * @returns `errorMessage` bila gagal (dialog yang dibatalkan tidak berpesan), dan `authorize`.
 *   Efek samping `authorize`: menampilkan dialog HP.
 */
export function usePinRecovery(onAuthorized: () => void) {
  const [errorMessage, setErrorMessage] = useState<string>()

  /** Menjalankan satu verifikasi. */
  const authorize = async () => {
    setErrorMessage(undefined)
    const result = await authorizePinRecovery(PIN_TEXT.lostCreate)
    if (result === 'success') return onAuthorized()
    if (result === 'failed') setErrorMessage(PIN_TEXT.failed)
  }

  return { errorMessage, authorize }
}
