/** Tempelan ke isian rahasia yang tersembunyi (QA T22-3). Fungsi murni. */

// Lebih pendek dari API key mana pun, lebih panjang dari ketikan biasa.
const MIN_KEY_LENGTH = 20

/**
 * Bila teks panjang tersisip ke teks yang tidak terlihat, mengambil sisipannya saja agar key lama
 * terganti, bukan tersambung. Isi lama yang lebih pendek dari key dianggap draf yang sedang
 * dilengkapi, jadi tidak diganti. Posisi sisip dihitung dari selisih kedua teks; bila posisinya di
 * tengah dan tidak bisa dipastikan, isian dibiarkan apa adanya daripada menebak.
 *
 * @param previous isi sebelum diubah.
 * @param next isi sesudah diubah.
 * @returns sisipannya, atau `next` bila ini bukan tempelan yang tersisip.
 */
export function replaceOnPaste(previous: string, next: string): string {
  const insertedLength = next.length - previous.length
  if (previous.length < MIN_KEY_LENGTH || insertedLength < MIN_KEY_LENGTH) return next

  /** Memeriksa apakah `next` sama dengan `previous` yang disisipi di `position`. */
  const isInsertedAt = (position: number) =>
    next.startsWith(previous.slice(0, position)) && next.endsWith(previous.slice(position))
  const positions = Array.from({ length: previous.length + 1 }, (_, index) => index).filter(
    isInsertedAt,
  )
  // Ujung awal atau akhir lebih mungkin daripada tengah, karena key diketuk di sisi teksnya.
  const edge = [previous.length, 0].find((position) => positions.includes(position))
  const position = edge ?? (positions.length === 1 ? positions[0] : undefined)
  return position === undefined ? next : next.slice(position, position + insertedLength)
}
