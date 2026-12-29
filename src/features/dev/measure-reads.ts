/** Pengukuran waktu baca Daftar dan Beranda di HP (task 16 dan 64). */
import type { AppDatabase } from '@/db/types'
import { groupByDay } from '@/features/transaksi/group-by-day'
import { periodRange, type PeriodKind } from '@/lib/period'
import { getCategoryBreakdown, getTotals } from '@/services/summary'
import { listTransactions } from '@/services/transactions'

/**
 * Mengukur lama satu pekerjaan.
 *
 * @param work pekerjaan yang diukur.
 * @returns hasil pekerjaan dan lamanya dalam milidetik bulat.
 */
export async function measureTime<Result>(work: () => Promise<Result>) {
  const startedAt = Date.now()
  const result = await work()
  return { result, ms: Date.now() - startedAt }
}

/**
 * Membaca semua yang dibaca Beranda untuk periode berjalan.
 *
 * @param db database aplikasi.
 * @param kind jenis periode.
 * @returns selesai bila terbaca.
 */
async function readHome(db: AppDatabase, kind: PeriodKind): Promise<void> {
  const range = periodRange(kind, Date.now())
  await getTotals(db, range)
  await getCategoryBreakdown(db, range, 'expense')
  await getCategoryBreakdown(db, range, 'income')
}

/**
 * Mengukur baca dan kelompokkan seluruh daftar, serta baca Beranda bulan dan tahun ini.
 * Gambar layar tidak ikut terhitung.
 *
 * @param db database aplikasi.
 * @returns jumlah baris daftar dan tiga lama waktu dalam milidetik. Tanpa efek samping.
 * @throws `AppError('DB_READ_FAILED')`.
 */
export async function measureReads(db: AppDatabase) {
  const list = await measureTime(async () => {
    const items = await listTransactions(db)
    groupByDay(items, Date.now())
    return items.length
  })
  const month = await measureTime(() => readHome(db, 'month'))
  const year = await measureTime(() => readHome(db, 'year'))
  return { rows: list.result, listMs: list.ms, monthMs: month.ms, yearMs: year.ms }
}
