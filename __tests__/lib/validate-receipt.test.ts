/** Test pemeriksaan jawaban Gemini: yang sah dipakai, yang rusak atau aneh dibuang. */
import { createEmptyReceipt, parseReceipt } from '@/lib/validate-receipt'

const NOW = new Date(2026, 11, 28, 14, 5).getTime()
const EMPTY = createEmptyReceipt(NOW)

/** Teks jawaban nota yang sah, dengan sebagian isi diganti. */
const answer = (changes: object = {}) =>
  JSON.stringify({
    isReceipt: true,
    total: 52000,
    store: 'Minimarket',
    date: '2026-12-23',
    description: 'Belanja di Minimarket',
    ...changes,
  })

it('memakai total, toko, tanggal (jam sekarang), dan keterangan', () => {
  expect(parseReceipt(answer(), NOW)).toEqual({
    amount: 52000,
    store: 'Minimarket',
    note: 'Belanja di Minimarket',
    occurredAt: new Date(2026, 11, 23, 14, 5).getTime(),
  })
})

it.each([
  undefined,
  null,
  42,
  {},
  '',
  'maaf, saya tidak bisa',
  '{"isReceipt": true, "total": 5',
  '```json\n{}\n```',
  'null',
  '[]',
  '"teks"',
  answer({ isReceipt: false }),
  answer({ isReceipt: 'true' }),
  answer({ isReceipt: 1 }),
])('mengosongkan semuanya untuk jawaban %j', (text) => {
  expect(parseReceipt(text, NOW)).toEqual(EMPTY)
})

it.each([null, undefined, '52000', 'Rp52.000', 0, -5000, 52000.5, 1_000_000_000_000, {}, [5]])(
  'mengosongkan total %j tanpa membuang isi lain',
  (total) => {
    expect(parseReceipt(answer({ total }), NOW)).toMatchObject({
      amount: null,
      store: 'Minimarket',
    })
  },
)

it.each([
  null,
  '',
  '23-12-2026',
  '2026-02-30',
  '2026-13-01',
  '1999-12-31',
  '0026-12-23',
  '2027-01-01',
  '2026-12-29',
  20261223,
])('memakai waktu sekarang untuk tanggal %j', (date) => {
  expect(parseReceipt(answer({ date }), NOW).occurredAt).toBe(NOW)
})

it.each([null, 7, { a: 1 }, ['x'], '   ', '\u200B\u200B'])(
  'mengosongkan toko dan keterangan %j',
  (value) => {
    expect(parseReceipt(answer({ store: value, description: value }), NOW)).toMatchObject({
      store: '',
      note: '',
    })
  },
)

it('menjadikan teks satu baris dan memotongnya sepanjang isian tanpa merusak emoji', () => {
  const receipt = parseReceipt(
    answer({ store: ' Toko\n\tMaju  Jaya ', description: `${'a'.repeat(199)}😀sisa` }),
    NOW,
  )

  expect(receipt.store).toBe('Toko Maju Jaya')
  expect(receipt.note).toBe('a'.repeat(199))
  expect(parseReceipt(answer({ store: 'b'.repeat(500) }), NOW).store).toHaveLength(100)
})

it('menerima total tepat di batas, menolak angka tak terhingga', () => {
  expect(parseReceipt(answer({ total: 999_999_999_999 }), NOW).amount).toBe(999_999_999_999)
  // `1e400` sah sebagai JSON tetapi terbaca `Infinity`.
  expect(parseReceipt('{"isReceipt":true,"total":1e400}', NOW).amount).toBeNull()
})

it('mengabaikan properti tambahan', () => {
  const receipt = parseReceipt(answer({ categoryId: 9, type: 'income' }), NOW)

  expect(Object.keys(receipt).sort()).toEqual(['amount', 'note', 'occurredAt', 'store'])
})
