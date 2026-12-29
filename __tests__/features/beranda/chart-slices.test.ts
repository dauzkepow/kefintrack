/** Test hitungan irisan grafik bulat. */
import colors from '@/constants/colors'
import { toArcs, toChartSlices, toOtherSlice } from '@/features/beranda/chart-slices'

/** Membuat `count` baris rincian, terbesar dulu. */
function rows(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    categoryId: index + 1,
    name: `K${index + 1}`,
    total: (count - index) * 1000,
    percent: 1,
  }))
}

it('tanpa kategori tidak ada irisan', () => {
  expect(toChartSlices([])).toEqual([])
  expect(toOtherSlice([])).toBeNull()
})

it('6 kategori tidak digabung', () => {
  expect(toChartSlices(rows(6))).toHaveLength(6)
  expect(toOtherSlice(rows(6))).toBeNull()
})

it('kategori ke-7 dan seterusnya digabung menjadi irisan abu', () => {
  const slices = toChartSlices(rows(9))

  expect(slices).toHaveLength(7)
  expect(slices[6]).toMatchObject({ color: colors.chart.other, total: 6000, percent: 3 })
})

it('busur bersambung, sebanding total, dan menutup seluruh keliling', () => {
  const arcs = toArcs(
    [
      { key: 'a', color: 'a', total: 999_999 },
      { key: 'b', color: 'b', total: 1 },
    ],
    1000,
  )

  expect(arcs[1].start).toBeCloseTo(arcs[0].length)
  expect(arcs[1].length).toBeGreaterThan(0)
  expect(arcs[0].length + arcs[1].length).toBeCloseTo(1000)
})
