/** Test aturan nama panggilan. */
import { cleanNickname, validateNickname } from '@/lib/validate-nickname'

it.each([
  ['', 'NICKNAME_REQUIRED'],
  ['   ', 'NICKNAME_REQUIRED'],
  ['\n\t', 'NICKNAME_REQUIRED'],
  ['\u200B\u200B', 'NICKNAME_REQUIRED'],
  ['\u3164\uFEFF', 'NICKNAME_REQUIRED'],
  // Penyambung emoji sendirian tidak tampak walau dipertahankan di nama simpan.
  ['\u200D\uFE0F', 'NICKNAME_REQUIRED'],
  ['a'.repeat(21), 'UNKNOWN'],
  ['a'.repeat(20), null],
  [`  ${'a'.repeat(20)}\u200B `, null],
  ['\u{1F600}'.repeat(20), null],
  ['Bayu', null],
])('menilai %j sebagai %s', (name, expected) => {
  expect(validateNickname(name)).toBe(expected)
})

it('merapikan spasi dan membuang karakter tak tampak', () => {
  expect(cleanNickname('  Mas\u200B   Bayu ')).toBe('Mas Bayu')
})
