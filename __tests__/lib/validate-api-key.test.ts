/** Test aturan API key. */
import { cleanApiKey, validateApiKey } from '@/lib/validate-api-key'

it('membuang spasi dan baris baru yang ikut tersalin', () => {
  expect(cleanApiKey('  kunci- uji\r\n\t')).toBe('kunci-uji')
  expect(validateApiKey('  kunci-uji\r\n')).toBeNull()
})

it.each(['', '   ', '\n', '\u200B', '\u200E', '\u00AD', '\u202C', '\u2066', '\u0000', '\uFEFF'])(
  'menganggap %j belum diisi',
  (key) => {
    expect(validateApiKey(key)).toBe('KEY_MISSING')
  },
)

it.each([
  '\u200B',
  '\u200E',
  '\u00AD',
  '\u202C',
  '\u2066',
  '\u0000',
  '\u201C',
  '\u2019',
  'é',
  '🔑',
])('menolak key yang disisipi %j', (character) => {
  expect(validateApiKey(`kunci${character}uji`)).toBe('KEY_INVALID')
})

it('menerima semua ASCII tampak', () => {
  expect(validateApiKey('AZaz09-_.~!#')).toBeNull()
})

it.each(['"kunci-uji"', "'kunci-uji'", '`kunci-uji`', 'GEMINI_API_KEY=kunci-uji'])(
  'menolak sisa salinan %j',
  (key) => {
    expect(validateApiKey(key)).toBe('KEY_INVALID')
  },
)
