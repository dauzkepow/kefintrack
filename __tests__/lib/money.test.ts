/** Test format rupiah (DESIGN bagian 2.5). */
import { formatRupiah, formatSignedRupiah, toAmountDigits } from '@/lib/money'

describe('formatRupiah', () => {
  it.each([
    [0, 'Rp0'],
    [1, 'Rp1'],
    [999, 'Rp999'],
    [52_000, 'Rp52.000'],
    [1_500_000, 'Rp1.500.000'],
    [999_999_999_999, 'Rp999.999.999.999'],
  ])('menulis %d sebagai %s', (amount, expected) => {
    expect(formatRupiah(amount)).toBe(expected)
  })
})

describe('formatSignedRupiah', () => {
  it('memberi tanda tambah pada pemasukan', () => {
    expect(formatSignedRupiah(1_500_000, 'income')).toBe('+Rp1.500.000')
  })

  it('memberi tanda minus tipografis pada pengeluaran', () => {
    expect(formatSignedRupiah(52_000, 'expense')).toBe('\u2212Rp52.000')
  })

  it('tidak memberi tanda pada pindah uang', () => {
    expect(formatSignedRupiah(52_000, 'transfer')).toBe('Rp52.000')
  })
})

it.each([
  ['', ''],
  ['0', '0'],
  ['007', '7'],
  ['1.500,a', '1500'],
  ['9999999999999', '999999999999'],
])('membersihkan ketikan "%s" menjadi "%s"', (text, expected) => {
  expect(toAmountDigits(text)).toBe(expected)
})
