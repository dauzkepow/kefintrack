/** Hook isian nama panggilan di Pengaturan. */
import { useRef, useState } from 'react'
import { Keyboard } from 'react-native'

import { useToast } from '@/components/toast'
import { PROFILE_TEXT } from '@/constants/texts'
import { getDatabase } from '@/db/client'
import { useNickname } from '@/features/pengaturan/use-nickname'
import { toErrorCode, type ErrorCode } from '@/lib/errors'
import { cleanNickname } from '@/lib/validate-nickname'
import { setNickname } from '@/services/settings'

/**
 * Mengelola isian nama: berisi nama tersimpan sampai pengguna mengetik.
 *
 * @returns `value`, `errorCode`, `isLoaded`, `isFailed` (gagal baca), `changeName`, dan `save`
 *   yang menyimpan sekali. Efek samping `save`: menulis database, menutup keyboard, dan
 *   menampilkan toast.
 */
export function useNicknameForm() {
  const { nickname, isFailed } = useNickname()
  // `null` berarti belum diketik, jadi isian mengikuti nama tersimpan.
  const [draft, setDraft] = useState<string | null>(null)
  const [errorCode, setErrorCode] = useState<ErrorCode | null>(null)
  // Ref, bukan state: ketukan kedua bisa datang sebelum layar dirender ulang.
  const isSaveLocked = useRef(false)
  const showToast = useToast()
  const value = draft ?? nickname ?? ''

  /** Mengganti isian; pesan error lama tidak berlaku lagi. */
  const changeName = (name: string) => {
    setErrorCode(null)
    setDraft(name)
  }

  /** Menyimpan lalu merapikan isian; saat gagal isian tetap dan nama lama tidak berubah. */
  const save = async () => {
    if (isSaveLocked.current) return
    isSaveLocked.current = true
    try {
      await setNickname(getDatabase(), value)
      setDraft(cleanNickname(value))
      setErrorCode(null)
      Keyboard.dismiss()
      showToast(PROFILE_TEXT.saved)
    } catch (error) {
      const failureCode = toErrorCode(error)
      console.warn(failureCode)
      setErrorCode(failureCode)
    } finally {
      isSaveLocked.current = false
    }
  }

  return { value, errorCode, isLoaded: nickname !== undefined, isFailed, changeName, save }
}
