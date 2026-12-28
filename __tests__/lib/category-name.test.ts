/** Test kunci pembanding nama kategori. */
import { toNameKey } from '@/lib/category-name'

it.each([
  ['Makan dan minum', 'makan dan minum'],
  ['  GAJI  ', 'gaji'],
  ['\tLainnya\n', 'lainnya'],
  ['   ', ''],
])('mengubah %j menjadi %j', (name, expected) => {
  expect(toNameKey(name)).toBe(expected)
})
