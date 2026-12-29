/** Test format rupiah (DESIGN bagian 2.5). */
import {
  formatRupiah,
  formatThousands,
  formatSignedRupiah,
  toAmountDigits,
  toAmountValue,
  formatDirectedRupiah,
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
  ['1500000', '1500000'],
  ['999.999.999.999', '999999999999'],
])('membaca isian "%s" menjadi "%s"', (text, expected) => {
  expect(toAmountDigits(text)).toBe(expected)
})

it.each([
  ['1.500,50', 1500],
  ['Rp1.500.000,00', 1_500_000],
  ['Rp 1.500,-', 1500],
  ['Rp.1.500', 1500],
  ['IDR 25.000', 25_000],
  [' Rp50.000\n', 50_000],
])('menerima tempelan "%s" sebagai %d, sen dibuang', (text, expected) => {
  expect(toAmountValue(toAmountDigits(text, '7000'))).toBe(expected)
})

it.each([
  // QA N1: pemisah format Inggris.
  '1,500',
  '1,500.50',
  'Rp1,500,000',
  '1,500,000',
  '1500.50',
  '1500.5',
  // QA N2: lebih dari satu kelompok angka.
  'Total 2 item Rp50.000',
  'Rp50.000 12/12',
  'Rp1500.50 (2x)',
  '1500. 50',
  // Pengelompokan salah, bukan satu jumlah utuh, atau di atas batas.
  '1.50',
  '15.00.000',
  '0.500',
  ',50',
  '25rb',
  '1,5 juta',
  '-5000',
  '9999999999999',
])('menolak tempelan "%s" dan mempertahankan isian lama', (text) => {
  expect(toAmountDigits(text, '7000')).toBe('7000')
  expect(toAmountDigits(text)).toBe('')
})

it('menolak tempelan yang disisipkan ke isian lama', () => {
  expect(toAmountDigits('1.5002.000', '1500')).toBe('1500')
})

it('menolak ketikan yang melewati batas tanpa membuang angka lain', () => {
  expect(toAmountDigits('1999.999.999.999', '999999999999')).toBe('999999999999')
})

it('membaca angka yang diketik satu per satu', () => {
  let digits = ''
  for (const key of '1500000') {
    digits = toAmountDigits(formatThousands(digits) + key, digits)
  }

  expect(digits).toBe('1500000')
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
  ['1.00', '1500', '100'],
  ['1.500', '1500,', '1500'],
])(
  'menganggap "%s" sesudah menghapus satu karakter sebagai titik ribuan',
  (text, previous, expected) => {
    expect(toAmountDigits(text, previous)).toBe(expected)
  },
)

// QA N4: beberapa karakter hilang sekaligus berarti blok lalu tempel, bukan tombol hapus.
it('tidak mengira "1.5" yang menimpa "1.500" sebagai penghapusan', () => {
  expect(toAmountDigits('1.5', '1500')).toBe('1500')
})

it('total nol tanpa tanda, selain itu bertanda arah', () => {
  expect(formatDirectedRupiah(0, 'expense')).toBe('Rp0')
  expect(formatDirectedRupiah(52_000, 'expense')).toBe('−Rp52.000')
  expect(formatDirectedRupiah(52_000, 'income')).toBe('+Rp52.000')
})
