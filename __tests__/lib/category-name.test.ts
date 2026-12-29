/** Test kunci pembanding nama kategori. */
import { cleanCategoryName, toNameKey } from '@/lib/category-name'

it.each([
  ['Makan dan minum', 'makan dan minum'],
  ['  GAJI  ', 'gaji'],
  ['\tLainnya\n', 'lainnya'],
  ['   ', ''],
])('mengubah %j menjadi %j', (name, expected) => {
  expect(toNameKey(name)).toBe(expected)
})

it.each([
  ['huruf besar', 'BELANJA'],
  ['spasi di tepi', '  Belanja  '],
  ['karakter lebar nol', 'Bel\u200Banja'],
  ['penanda urutan byte', '\uFEFFBelanja'],
  ['tanda hubung lunak', 'Belan\u00ADja'],
  ['pembalik arah teks', '\u202EBelanja\u202C'],
  ['huruf lebar penuh', '\uFF22\uFF45\uFF4C\uFF41\uFF4E\uFF4A\uFF41'],
])('menganggap sama nama yang berbeda hanya pada %s', (_, name) => {
  expect(toNameKey(name)).toBe('belanja')
})

it.each(['Jajan  anak', 'Jajan\u00A0anak', 'Jajan\tanak', 'Jajan \u200B anak'])(
  'menyatukan spasi pada %j',
  (name) => {
    expect(toNameKey(name)).toBe('jajan anak')
    expect(cleanCategoryName(name)).toBe('Jajan anak')
  },
)

it.each(['\u200B', '\u200D\u200D', '\u3164', '\u2800 \u2060', '\uFFA0'])(
  'menganggap %j kosong',
  (name) => {
    expect(toNameKey(name)).toBe('')
  },
)

it('mempertahankan huruf besar dan emoji gabungan di nama simpan', () => {
  const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}'

  expect(cleanCategoryName(` Anak ${family} `)).toBe(`Anak ${family}`)
})
