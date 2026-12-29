/** Hitungan irisan grafik bulat (DESIGN 2.1, "Warna grafik"). */
import colors from '@/constants/colors'
import type { CategoryTotal } from '@/services/summary'

const RANK_COLORS = [
  colors.chart[1],
  colors.chart[2],
  colors.chart[3],
  colors.chart[4],
  colors.chart[5],
  colors.chart[6],
]

/** Satu irisan grafik. `total` menentukan panjangnya. */
export type ChartSlice = { key: string; color: string; total: number }

/** Gabungan kategori di luar warna yang tersedia. */
export type OtherSlice = ChartSlice & { percent: number }

/** Panjang dan titik mulai satu irisan di keliling cincin. */
export type Arc = { start: number; length: number }

/**
 * Memberi warna menurut urutan besarnya kategori.
 *
 * @param rank urutan mulai 0, terbesar dulu.
 * @returns warna token; abu "Kategori lain" mulai urutan ke-7.
 */
export function colorOfRank(rank: number): string {
  return RANK_COLORS[rank] ?? colors.chart.other
}

/**
 * Menggabungkan kategori ke-7 dan seterusnya menjadi satu.
 *
 * @param rows rincian terbesar dulu.
 * @returns irisan "Kategori lain", atau `null` bila kategorinya 6 atau kurang.
 */
export function toOtherSlice(rows: CategoryTotal[]): OtherSlice | null {
  const rest = rows.slice(RANK_COLORS.length)
  if (rest.length === 0) return null
  return {
    key: 'other',
    color: colors.chart.other,
    total: rest.reduce((sum, row) => sum + row.total, 0),
    percent: rest.reduce((sum, row) => sum + row.percent, 0),
  }
}

/**
 * Menyusun irisan grafik dari rincian kategori.
 *
 * @param rows rincian terbesar dulu.
 * @returns paling banyak 6 irisan kategori ditambah "Kategori lain".
 */
export function toChartSlices(rows: CategoryTotal[]): ChartSlice[] {
  const top = rows.slice(0, RANK_COLORS.length).map((row, rank) => ({
    key: String(row.categoryId),
    color: colorOfRank(rank),
    total: row.total,
  }))
  const other = toOtherSlice(rows)
  return other ? [...top, other] : top
}

/**
 * Membagi keliling cincin sebanding dengan `total` (bukan persen bulat, agar kategori 0%
 * tetap tergambar dan cincin tidak bercelah).
 *
 * @param slices irisan dengan `total` di atas 0.
 * @param circumference keliling cincin.
 * @returns satu busur per irisan, berurutan dan bersambung.
 */
export function toArcs(slices: ChartSlice[], circumference: number): Arc[] {
  const grandTotal = slices.reduce((sum, slice) => sum + slice.total, 0)
  let start = 0
  return slices.map((slice) => {
    const arc = { start, length: (slice.total / grandTotal) * circumference }
    start += arc.length
    return arc
  })
}
