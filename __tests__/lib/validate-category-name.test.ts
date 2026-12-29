/** Test aturan nama kategori. */
import { validateCategoryName } from '@/lib/validate-category-name'

const TAKEN = ['Belanja', 'Lainnya']

it.each([
  ['', 'CATEGORY_NAME_REQUIRED'],
  ['   ', 'CATEGORY_NAME_REQUIRED'],
  ['\u200B\u200B', 'CATEGORY_NAME_REQUIRED'],
  ['belanja', 'CATEGORY_NAME_TAKEN'],
  [' LAINNYA ', 'CATEGORY_NAME_TAKEN'],
  ['Be\u200Blanja', 'CATEGORY_NAME_TAKEN'],
  ['a'.repeat(31), 'UNKNOWN'],
  ['a', null],
  ['a'.repeat(30), null],
  // Dipangkas dulu, baru diukur.
  [`  ${'a'.repeat(30)}  `, null],
  // Satu emoji dihitung satu huruf walau dua unit UTF-16.
  ['\u{1F600}'.repeat(30), null],
  ['Belanja bulanan', null],
])('menilai %j sebagai %s', (name, expected) => {
  expect(validateCategoryName(name, TAKEN)).toBe(expected)
})
