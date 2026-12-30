/** Hook isian API key Gemini di Pengaturan. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Keyboard } from 'react-native'

import { useToast } from '@/components/toast'
import { API_KEY_TEXT } from '@/constants/texts'
import { useReveal } from '@/features/pengaturan/use-reveal'
import { toErrorCode, type ErrorCode } from '@/lib/errors'
import { cleanApiKey } from '@/lib/validate-api-key'
import { getApiKey, setApiKey } from '@/services/settings'

/**
 * Membaca API key tersimpan menjadi isi awal isian.
 *
 * @returns `value` (kosong tak terdefinisi selama belum terbaca), `setValue`, `isFailed`, dan
 *   `reload`. Efek samping: membaca SecureStore dan mencatat kode error.
 */
function useStoredApiKey() {
  const [value, setValue] = useState<string>()
  const [isFailed, setIsFailed] = useState(false)

  const reload = useCallback(() => {
    getApiKey()
      .then((stored) => {
        setValue(stored ?? '')
        setIsFailed(false)
      })
      .catch((error: unknown) => {
        console.warn(toErrorCode(error))
        setIsFailed(true)
      })
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  return { value, setValue, isFailed, reload }
}

/**
 * Mengelola isian API key: tersembunyi sampai diminta tampil.
 *
 * @returns `value`, `isLoaded`, `isFailed` (gagal baca), `isRevealed`, `errorCode`, `reload`,
 *   `changeKey`, `toggleReveal`, dan `save` yang menyimpan sekali. Efek samping `save`:
 *   menulis SecureStore, menutup keyboard, dan menampilkan toast.
 */
export function useApiKeyForm() {
  const { value, setValue, isFailed, reload } = useStoredApiKey()
  const { isRevealed, toggleReveal, hide } = useReveal()
  const [errorCode, setErrorCode] = useState<ErrorCode | null>(null)
  // Ref, bukan state: ketukan kedua bisa datang sebelum layar dirender ulang.
  const isSaveLocked = useRef(false)
  const showToast = useToast()

  /** Mengganti isian; pesan error lama tidak berlaku lagi. */
  const changeKey = (key: string) => {
    setErrorCode(null)
    setValue(key)
  }

  /** Menyimpan lalu menyembunyikan isian; saat gagal isian tetap dan key lama tidak berubah. */
  const save = async () => {
    if (isSaveLocked.current || value === undefined) return
    isSaveLocked.current = true
    try {
      await setApiKey(value)
      setValue(cleanApiKey(value))
      hide()
      setErrorCode(null)
      Keyboard.dismiss()
      showToast(API_KEY_TEXT.saved)
    } catch (error) {
      const failureCode = toErrorCode(error)
      console.warn(failureCode)
      setErrorCode(failureCode)
    } finally {
      isSaveLocked.current = false
    }
  }

  return {
    value: value ?? '',
    isLoaded: value !== undefined,
    isFailed,
    isRevealed,
    errorCode,
    reload,
    changeKey,
    toggleReveal,
    save,
  }
}
