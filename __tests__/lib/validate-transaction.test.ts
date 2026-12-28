/** Test batas validasi transaksi (PRD F-01.3, F-01.4, dan aturan bisnis F-01). */
import type { TransactionInput } from '@/lib/transaction-types'
import { validateTransaction } from '@/lib/validate-transaction'

const NOW = new Date(2026, 11, 27, 14, 5).getTime()
const MAX = 999_999_999_999
const ONE_DAY_MS = 24 * 60 * 60 * 1000

/** Membuat transaksi sah, lalu menimpa isian yang sedang diuji. */
function buildInput(overrides: Partial<TransactionInput> = {}): TransactionInput {
  return { type: 'expense', amount: 52_000, occurredAt: NOW, source: 'manual', ...overrides }
}

/** Menjalankan validasi terhadap waktu sekarang yang tetap. */
function validate(overrides: Partial<TransactionInput>) {
  return validateTransaction(buildInput(overrides), NOW)
}

describe('nominal', () => {
  it.each([0, -1, NaN])('menolak %p sebagai belum diisi', (amount) => {
    expect(validate({ amount })).toBe('AMOUNT_REQUIRED')
  })

  it.each([1, MAX])('menerima batas %d', (amount) => {
    expect(validate({ amount })).toBeNull()
  })

  it.each([MAX + 1, Infinity])('menolak %p sebagai terlalu besar', (amount) => {
    expect(validate({ amount })).toBe('AMOUNT_TOO_LARGE')
  })

  it('menolak rupiah pecahan', () => {
    expect(validate({ amount: 1.5 })).toBe('UNKNOWN')
  })
})

describe('biaya', () => {
  it.each([undefined, 0, MAX])('menerima %p', (fee) => {
    expect(validate({ fee })).toBeNull()
  })

  it('menolak biaya di atas batas, juga pada pindah uang', () => {
    expect(validate({ type: 'transfer', fee: MAX + 1 })).toBe('AMOUNT_TOO_LARGE')
  })

  it.each([-1, 2.5, NaN])('menolak %p', (fee) => {
    expect(validate({ fee })).toBe('UNKNOWN')
  })

  it('mengabaikan biaya pada pemasukan', () => {
    expect(validate({ type: 'income', fee: -1 })).toBeNull()
  })
})

describe('tanggal', () => {
  it.each([NOW, NOW - 1])('menerima waktu %d', (occurredAt) => {
    expect(validate({ occurredAt })).toBeNull()
  })

  it.each([NOW + 1, NOW + ONE_DAY_MS])('menolak masa depan %d', (occurredAt) => {
    expect(validate({ occurredAt })).toBe('DATE_IN_FUTURE')
  })

  it('menolak waktu yang tidak sah', () => {
    expect(validate({ occurredAt: NaN })).toBe('UNKNOWN')
  })
})

describe.each([
  ['store', 100],
  ['note', 200],
] as const)('panjang %s', (field, maxLength) => {
  it(`menerima tepat ${maxLength} karakter`, () => {
    expect(validate({ [field]: 'a'.repeat(maxLength) })).toBeNull()
  })

  it(`menolak ${maxLength + 1} karakter`, () => {
    expect(validate({ [field]: 'a'.repeat(maxLength + 1) })).toBe('UNKNOWN')
  })

  it('tidak menghitung spasi tepi', () => {
    expect(validate({ [field]: `  ${'a'.repeat(maxLength)}  ` })).toBeNull()
  })
})

/** Menjalankan validasi dengan isian yang melanggar tipe, seperti data dari luar aplikasi. */
function validateRaw(overrides: Record<string, unknown>) {
  return validate(overrides as Partial<TransactionInput>)
}

describe('data dari luar', () => {
  it.each([undefined, null, ''])('menganggap nominal %p belum diisi', (amount) => {
    expect(validateRaw({ amount })).toBe('AMOUNT_REQUIRED')
  })

  it.each(['store', 'note'])('menganggap %s null sebagai kosong', (field) => {
    expect(validateRaw({ [field]: null })).toBeNull()
  })

  it.each([
    ['store', 5],
    ['store', {}],
    ['note', 5],
    ['note', ['a']],
  ])('menolak %s bukan teks: %p', (field, value) => {
    expect(validateRaw({ [field]: value })).toBe('UNKNOWN')
  })

  it.each(['abc', '', undefined, null])('menolak jenis %p', (type) => {
    expect(validateRaw({ type })).toBe('UNKNOWN')
  })

  it.each(['abc', '', undefined, null])('menolak asal %p', (source) => {
    expect(validateRaw({ source })).toBe('UNKNOWN')
  })

  it.each(['transfer', 'income'] as const)('menerima jenis %s', (type) => {
    expect(validate({ type })).toBeNull()
  })

  it.each(['scan', 'notification'] as const)('menerima asal %s', (source) => {
    expect(validate({ source })).toBeNull()
  })
})

describe('urutan pemeriksaan', () => {
  it('melaporkan nominal lebih dulu daripada tanggal', () => {
    expect(validate({ amount: 0, occurredAt: NOW + 1 })).toBe('AMOUNT_REQUIRED')
  })
})
