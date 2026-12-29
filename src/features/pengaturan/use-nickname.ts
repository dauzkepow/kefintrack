/** Hook nama panggilan tersimpan, dipakai sapaan Beranda dan isian Pengaturan. */
import { useLiveQuery } from 'drizzle-orm/expo-sqlite'
import { useEffect, useState } from 'react'

import { getDatabase } from '@/db/client'
import { toErrorCode, type ErrorCode } from '@/lib/errors'
import { getNickname, selectNickname } from '@/services/settings'

// Diketik agar salah tulis kode ketahuan saat build.
const READ_ERROR_CODE: ErrorCode = 'DB_READ_FAILED'

/** Hasil baca terakhir; `nickname` kosong berarti gagal. */
type ReadResult = { nickname?: string }

/**
 * Membaca nama panggilan, dan membacanya lagi setiap tabel pengaturan berubah.
 *
 * `useLiveQuery` tidak pernah menghapus errornya, jadi "Coba lagi" harus memasang ulang
 * komponen yang memakai hook ini.
 *
 * @returns `nickname` (kosong selama belum terbaca atau bila gagal) dan `isFailed`. Efek
 *   samping: membaca database, mendengarkan perubahannya, dan mencatat kode error.
 */
export function useNickname() {
  const { updatedAt, error } = useLiveQuery(selectNickname(getDatabase()))
  const [result, setResult] = useState<ReadResult>()

  useEffect(() => {
    if (updatedAt === undefined) return
    getNickname(getDatabase())
      .then((nickname) => setResult({ nickname }))
      .catch((readError: unknown) => {
        console.warn(toErrorCode(readError))
        setResult({})
      })
  }, [updatedAt])

  useEffect(() => {
    if (error) console.warn(READ_ERROR_CODE)
  }, [error])

  const isFailed = error !== undefined || (result !== undefined && result.nickname === undefined)

  return { nickname: isFailed ? undefined : result?.nickname, isFailed }
}
