/** Hook total dan rincian kategori satu periode yang ikut berubah saat datanya berubah. */
import { useEffect, useState } from 'react'

import { getDatabase } from '@/db/client'
import type { AppDatabase } from '@/db/types'
import { useCoalescedQuery } from '@/features/database/use-coalesced-query'
import { useCategoryVersion } from '@/features/kategori/use-category-version'
import type { CategoryType } from '@/lib/category-types'
import { toErrorCode, type ErrorCode } from '@/lib/errors'
import type { Range } from '@/lib/range'
import {
  getCategoryBreakdown,
  getTotals,
  type CategoryTotal,
  type Totals,
} from '@/services/summary'
import { selectTransactionChanges } from '@/services/transactions'

// Diketik agar salah tulis kode ketahuan saat build.
const READ_ERROR_CODE: ErrorCode = 'DB_READ_FAILED'

/** Total satu periode beserta rincian kategori kedua jenisnya. */
export type PeriodReport = {
  totals: Totals
  categories: Record<CategoryType, CategoryTotal[]>
}

/** Hasil baca terakhir beserta rentang asalnya. */
type ReadResult = Range & { report?: PeriodReport }

/**
 * Membaca total dan kedua rincian sekaligus, agar angka kartu, grafik, dan daftar selalu
 * dari keadaan yang sama dan pindah Pengeluaran/Pemasukan tidak perlu memuat lagi.
 *
 * @param db database aplikasi.
 * @param range rentang periode.
 * @returns laporan periode.
 * @throws `AppError` dari service `summary`.
 */
async function readReport(db: AppDatabase, range: Range): Promise<PeriodReport> {
  const [totals, expense, income] = await Promise.all([
    getTotals(db, range),
    getCategoryBreakdown(db, range, 'expense'),
    getCategoryBreakdown(db, range, 'income'),
  ])
  return { totals, categories: { expense, income } }
}

/**
 * Membaca laporan satu rentang, dan membacanya lagi setiap transaksi atau kategori ditambah,
 * diubah, atau dihapus.
 *
 * `useCoalescedQuery` tidak pernah menghapus errornya, jadi "Coba lagi" harus memasang ulang
 * komponen yang memakai hook ini.
 *
 * @param range rentang periode.
 * @returns `report` (kosong selama belum terbaca untuk rentang ini atau bila gagal) dan
 *   `isFailed`. Efek samping: membaca database, mendengarkan perubahannya, dan mencatat
 *   kode error.
 */
export function usePeriodReport({ from, to }: Range) {
  const { updatedAt, error } = useCoalescedQuery(
    selectTransactionChanges(getDatabase()),
    'transactions',
  )
  const categoryVersion = useCategoryVersion()
  const [result, setResult] = useState<ReadResult>()

  useEffect(() => {
    if (updatedAt === undefined) return
    // Jawaban untuk periode yang sudah ditinggalkan tidak boleh menimpa yang baru.
    let isOutdated = false
    readReport(getDatabase(), { from, to })
      .then((report) => {
        if (!isOutdated) setResult({ from, to, report })
      })
      .catch((readError: unknown) => {
        // Hanya kode yang dicatat, karena pesan asli SQLite bisa memuat isi data.
        console.warn(toErrorCode(readError))
        if (!isOutdated) setResult({ from, to })
      })
    return () => {
      isOutdated = true
    }
  }, [from, to, updatedAt, categoryVersion])

  useEffect(() => {
    if (error) console.warn(READ_ERROR_CODE)
  }, [error])

  // Angka periode lain tidak boleh tampil di bawah label periode ini.
  const current = result?.from === from && result.to === to ? result : undefined
  const isFailed = error !== undefined || (current !== undefined && !current.report)

  return { report: isFailed ? undefined : current?.report, isFailed }
}
