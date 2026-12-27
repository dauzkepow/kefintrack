/** Aturan nama kategori yang dipakai seed dan, nanti, service kategori. */

/**
 * Membuat kunci pembanding nama kategori, karena huruf besar dan kecil dianggap sama.
 *
 * @param name nama kategori.
 * @returns nama berhuruf kecil tanpa spasi di tepi.
 */
export function toNameKey(name: string): string {
  return name.trim().toLowerCase()
}
