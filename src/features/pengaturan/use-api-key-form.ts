/** Hook isian API key Gemini di Pengaturan. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Keyboard } from 'react-native'

import { useToast } from '@/components/toast'
import { API_KEY_TEST_TEXT, API_KEY_TEXT } from '@/constants/texts'
import { useApiKeyTest } from '@/features/pengaturan/use-api-key-test'
import { useReveal } from '@/features/pengaturan/use-reveal'
import { toErrorCode, type ErrorCode } from '@/lib/errors'
import { replaceOnPaste } from '@/lib/replace-on-paste'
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
 * Menulis API key dari isian ke SecureStore.
 *
 * @param onSaved dipanggil dengan key bersih setelah tertulis.
 * @returns `saveErrorCode`, `clearSaveError`, dan `persist(key, message)` yang menulis sekali.
 *   Efek samping `persist`: menulis SecureStore, menutup keyboard, menampilkan toast `message`.
 */
function useSaveApiKey(onSaved: (key: string) => void) {
  const [saveErrorCode, setSaveErrorCode] = useState<ErrorCode | null>(null)
  // Ref, bukan state: ketukan kedua bisa datang sebelum layar dirender ulang.
  const isSaveLocked = useRef(false)
  const showToast = useToast()

  /** Menyimpan; saat gagal isian tetap dan key lama tidak berubah. */
  const persist = async (key: string, message: string) => {
    if (isSaveLocked.current) return
    isSaveLocked.current = true
    try {
      await setApiKey(key)
      onSaved(cleanApiKey(key))
      setSaveErrorCode(null)
      Keyboard.dismiss()
      showToast(message)
    } catch (error) {
      const failureCode = toErrorCode(error)
      console.warn(failureCode)
      setSaveErrorCode(failureCode)
    } finally {
      isSaveLocked.current = false
    }
  }

  return { saveErrorCode, clearSaveError: () => setSaveErrorCode(null), persist }
}

/**
 * Mengelola isian API key: tersembunyi sampai diminta tampil. Tes memakai isi yang sedang ada di
 * isian, dan key yang diterima Gemini langsung disimpan, sehingga key yang dites sama dengan key
 * yang nanti dipakai, dan key yang ditolak tidak menimpa key lama.
 *
 * @returns `value`, `isLoaded`, `isFailed` (gagal baca), `isRevealed`, `isTesting`, `errorCode`
 *   (gagal simpan), `testErrorCode`, `reload`, `changeKey`, `toggleReveal`, `save`, dan `test`.
 */
export function useApiKeyForm() {
  const { value, setValue, isFailed, reload } = useStoredApiKey()
  const { isRevealed, toggleReveal, hide } = useReveal()
  const { isTesting, testErrorCode, runTest, resetTest } = useApiKeyTest()
  const { saveErrorCode, clearSaveError, persist } = useSaveApiKey((key) => {
    setValue(key)
    hide()
  })

  /** Mengganti isian; pesan error lama tidak berlaku lagi. */
  const changeKey = (key: string) => {
    clearSaveError()
    resetTest()
    // Saat tersembunyi, tempelan mengganti key lama walau kursor ada di tengah teks.
    setValue(isRevealed ? key : replaceOnPaste(value ?? '', key))
  }

  /**
   * Menyimpan isi isian tanpa menghubungi Gemini. Efek samping: menghapus pesan tes, menulis
   * SecureStore, menutup keyboard, dan menampilkan toast.
   */
  const save = async () => {
    if (value === undefined || isTesting) return
    resetTest()
    await persist(value, API_KEY_TEXT.saved)
  }

  /**
   * Menguji isi isian, lalu menyimpannya bila diterima. Efek samping: menutup keyboard,
   * permintaan jaringan, dan bila diterima menulis SecureStore serta menampilkan toast.
   */
  const test = async () => {
    if (value === undefined) return
    clearSaveError()
    Keyboard.dismiss()
    if (await runTest(value)) await persist(value, API_KEY_TEST_TEXT.success)
  }

  return {
    value: value ?? '',
    isLoaded: value !== undefined,
    isFailed,
    isRevealed,
    isTesting,
    errorCode: saveErrorCode,
    testErrorCode,
    reload,
    changeKey,
    toggleReveal,
    save,
    test,
  }
}
