/** Test format rupiah (DESIGN bagian 2.5). */
import {
  formatRupiah,
  formatThousands,
  formatSignedRupiah,
  toAmountDigits,
  toAmountValue,
} from '@/lib/money'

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
  ['1.500,a', '1500,'],
  ['9999999999999', '999999999999'],
])('membersihkan ketikan "%s" menjadi "%s"', (text, expected) => {
  expect(toAmountDigits(text)).toBe(expected)
})

it.each([
  ['1.500,50', 1500],
  ['Rp1.500.000,00', 1_500_000],
  ['Rp 1.500,-', 1500],
  ['Rp.1.500', 1500],
  ['IDR 25.000', 25_000],
  ['1500.50', 1500],
  ['1500.5', 1500],
  // Format Inggris dibaca sebagai koma desimal: mengecil, tidak pernah membesar.
  ['1,500.50', 1],
  [',50', 0],
])('membaca tempelan "%s" sebagai %d, sen tidak membesarkan jumlah', (text, expected) => {
  expect(toAmountValue(toAmountDigits(text))).toBe(expected)
})

it.each([',', '.'])('menolak angka yang diketik sesudah "%s"', (separator) => {
  let digits = ''
  for (const key of ['1', '5', '0', '0', separator, '5', '0']) {
    digits = toAmountDigits(formatThousands(digits) + key, digits)
  }

  expect(digits).toBe('1500,')
})

it.each([
  ['1.50', '1500', '150'],
  ['1.5', '1500', '15'],
  ['1.00', '1500', '100'],
  ['1.500', '1500,', '1500'],
])('menganggap "%s" sesudah menghapus sebagai titik ribuan', (text, previous, expected) => {
  expect(toAmountDigits(text, previous)).toBe(expected)
})
