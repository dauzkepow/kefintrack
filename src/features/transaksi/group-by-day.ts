/** Pengelompokan daftar transaksi per hari (DESIGN L-05). */
import { formatDate } from '@/lib/date-time'

/** Satu kelompok hari untuk `SectionList`. */
export type DaySection<Item> = { title: string; data: Item[] }

/**
 * Mengelompokkan transaksi per tanggal menurut zona waktu HP, tanpa mengubah urutannya.
 *
 * @param items transaksi yang sudah berurutan menurut waktu.
 * @param now waktu sekarang (epoch ms), untuk "Hari ini" dan "Kemarin".
 * @returns satu kelompok per tanggal.
 */
export function groupByDay<Item extends { occurredAt: number }>(
  items: Item[],
  now: number,
): DaySection<Item>[] {
  const sections: DaySection<Item>[] = []
  for (const item of items) {
    // Judul memuat tanggal lengkap, jadi aman dipakai sebagai penanda hari.
    const title = formatDate(item.occurredAt, now)
    const last = sections.at(-1)
    if (last?.title === title) last.data.push(item)
    else sections.push({ title, data: [item] })
  }
  return sections
}
