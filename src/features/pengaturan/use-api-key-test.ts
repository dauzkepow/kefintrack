/** Hook "Tes API key": menjalankan satu tes pada satu waktu dan menyimpan penyebab gagalnya. */
import { useEffect, useRef, useState } from 'react'

import { toErrorCode, type ErrorCode } from '@/lib/errors'
import { testApiKey } from '@/services/gemini'

/**
 * Mengelola keadaan tes API key.
 *
 * @returns `isTesting`, `testErrorCode`, `resetTest` untuk membuang pesan lama, dan `runTest`
 *   yang bernilai `true` hanya bila Gemini menerima key dan komponennya masih terpasang. Efek samping `runTest`: permintaan
 *   jaringan dan mencatat kode error (tanpa key).
 */
export function useApiKeyTest() {
  const [isTesting, setIsTesting] = useState(false)
  const [testErrorCode, setTestErrorCode] = useState<ErrorCode | null>(null)
  // Ref, bukan state: ketukan kedua bisa datang sebelum layar dirender ulang.
  const isTestLocked = useRef(false)
  const isMounted = useRef(true)

  useEffect(() => {
    isMounted.current = true
    return () => {
      isMounted.current = false
    }
  }, [])

  /** Menguji satu key; panggilan saat tes masih berjalan diabaikan. */
  const runTest = async (key: string): Promise<boolean> => {
    if (isTestLocked.current) return false
    isTestLocked.current = true
    setIsTesting(true)
    setTestErrorCode(null)
    try {
      await testApiKey(key)
      // Isian bisa sudah dilepas oleh hapus data; key itu tidak boleh ditulis lagi.
      return isMounted.current
    } catch (error) {
      const failureCode = toErrorCode(error)
      console.warn(failureCode)
      setTestErrorCode(failureCode)
      return false
    } finally {
      isTestLocked.current = false
      setIsTesting(false)
    }
  }

  return { isTesting, testErrorCode, runTest, resetTest: () => setTestErrorCode(null) }
}
