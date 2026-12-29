/** Aturan nama kategori: perapian nama simpan dan kunci pembanding. Fungsi murni. */

export const CATEGORY_NAME_MAX_LENGTH = 30

/**
 * Rentang titik kode yang tidak tampak di layar (kontrol, lebar nol, arah teks, pengisi kosong).
 * Ditulis sebagai angka, bukan `\p{...}`, agar pasti sama di HP (Hermes) dan di test.
 */
const INVISIBLE_RANGES: readonly (readonly [number, number])[] = [
  [0x00, 0x1f],
  [0x7f, 0x9f],
  [0xad, 0xad],
  [0x34f, 0x34f],
  [0x61c, 0x61c],
  [0x115f, 0x1160],
  [0x17b4, 0x17b5],
  [0x180b, 0x180f],
  [0x200b, 0x200f],
  [0x202a, 0x202e],
  [0x2060, 0x206f],
  [0x2800, 0x2800],
  [0x3164, 0x3164],
  [0xfe00, 0xfe0f],
  [0xfeff, 0xfeff],
  [0xffa0, 0xffa0],
  [0xfff9, 0xfffb],
  [0xe0000, 0xe0fff],
]

// Penyambung dan pemilih varian ikut membentuk emoji, jadi dipertahankan di nama simpan.
const EMOJI_PARTS = ['\u200D', '\uFE0F']

/**
 * Memeriksa satu karakter tidak tampak. Tab dan baris baru tidak termasuk, karena
 * diperlakukan sebagai spasi.
 *
 * @param character satu titik kode.
 * @returns `true` bila harus dibuang.
 */
function isInvisible(character: string): boolean {
  // U+FEFF dianggap spasi oleh `\s`, padahal lebarnya nol.
  if (/\s/.test(character) && character !== '\uFEFF') return false
  const codePoint = character.codePointAt(0) ?? 0
  return INVISIBLE_RANGES.some(([from, to]) => codePoint >= from && codePoint <= to)
}

/**
 * Merapikan nama sebelum disimpan: karakter tak tampak dibuang, spasi beruntun jadi satu,
 * dan tepi dipangkas.
 *
 * @param name nama apa adanya dari isian.
 * @returns nama rapi; kosong bila tidak ada yang tampak.
 */
export function cleanCategoryName(name: string): string {
  return Array.from(name.normalize('NFC'))
    .filter((character) => EMOJI_PARTS.includes(character) || !isInvisible(character))
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Membuat kunci pembanding nama kategori. Nama yang tampak sama menghasilkan kunci sama:
 * beda huruf besar, spasi, bentuk huruf (misalnya huruf lebar penuh), atau karakter tak tampak.
 *
 * @param name nama kategori.
 * @returns kunci pembanding; kosong bila tidak ada yang tampak.
 */
export function toNameKey(name: string): string {
  const visible = Array.from(name.normalize('NFKC'))
    .filter((character) => !isInvisible(character))
    .join('')
  return visible.replace(/\s+/g, ' ').trim().toLowerCase()
}

/**
 * Memeriksa teks punya minimal satu karakter yang tampak. Dipakai juga untuk toko dan
 * keterangan transaksi.
 *
 * @param text teks apa adanya.
 * @returns `false` bila kosong, hanya spasi, atau hanya karakter tak tampak.
 */
export function hasVisibleText(text: string): boolean {
  return toNameKey(text) !== ''
}
