/** Hook total satu periode yang ikut berubah saat tabel transaksi berubah. */
import { useLiveQuery } from 'drizzle-orm/expo-sqlite'
import { useEffect, useState } from 'react'

import { getDatabase } from '@/db/client'
import { toErrorCode, type ErrorCode } from '@/lib/errors'
import type { Range } from '@/lib/range'
import { getTotals, type Totals } from '@/services/summary'
import { selectTransactionChanges } from '@/services/transactions'

// Diketik agar salah tulis kode ketahuan saat build.
const READ_ERROR_CODE: ErrorCode = 'DB_READ_FAILED'

/** Hasil baca terakhir beserta rentang asalnya. */
type ReadResult = Range & { totals?: Totals }

/**
 * Membaca total satu rentang, dan membacanya lagi setiap transaksi ditambah, diubah, atau
 * dihapus.
 *
 * `useLiveQuery` tidak pernah menghapus errornya, jadi "Coba lagi" harus memasang ulang
 * komponen yang memakai hook ini.
 *
 * @param range rentang periode.
 * @returns `totals` (kosong selama belum terbaca untuk rentang ini atau bila gagal) dan
 *   `isFailed`. Efek samping: membaca database, mendengarkan perubahannya, dan mencatat
 *   kode error.
 */
export function useTotals({ from, to }: Range) {
  const { updatedAt, error } = useLiveQuery(selectTransactionChanges(getDatabase()))
  const [result, setResult] = useState<ReadResult>()

  useEffect(() => {
    if (updatedAt === undefined) return
    // Jawaban untuk periode yang sudah ditinggalkan tidak boleh menimpa yang baru.
    let isOutdated = false
    getTotals(getDatabase(), { from, to })
      .then((totals) => {
        if (!isOutdated) setResult({ from, to, totals })
      })
      .catch((readError: unknown) => {
        // Hanya kode yang dicatat, karena pesan asli SQLite bisa memuat isi data.
        console.warn(toErrorCode(readError))
        if (!isOutdated) setResult({ from, to })
      })
    return () => {
      isOutdated = true
    }
  }, [from, to, updatedAt])

  useEffect(() => {
    if (error) console.warn(READ_ERROR_CODE)
  }, [error])

  // Angka periode lain tidak boleh tampil di bawah label periode ini.
  const current = result?.from === from && result.to === to ? result : undefined
  const isFailed = error !== undefined || (current !== undefined && !current.totals)

  return { totals: isFailed ? undefined : current?.totals, isFailed }
}
