/** Aturan nama panggilan yang boleh disimpan (PRD F-02.6 sampai F-02.8). Fungsi murni. */
import { cleanCategoryName, hasVisibleText } from '@/lib/category-name'
import type { ErrorCode } from '@/lib/errors'

export const DEFAULT_NICKNAME = 'Bayu'
export const NICKNAME_MAX_LENGTH = 20

/**
 * Merapikan nama panggilan dengan aturan yang sama seperti nama kategori.
 *
 * @param name nama apa adanya.
 * @returns nama tanpa karakter tak tampak dan spasi berlebih.
 */
export function cleanNickname(name: string): string {
  return cleanCategoryName(name)
}

/**
 * Memeriksa nama panggilan: ada yang tampak dan maksimal 20 karakter.
 *
 * @param name nama dari isian atau database.
 * @returns kode error, atau `null` bila sah.
 */
export function validateNickname(name: string): ErrorCode | null {
  if (!hasVisibleText(name)) return 'NICKNAME_REQUIRED'
  // API.md belum punya kode nama kepanjangan; di layar sudah dicegah lewat `maxLength`.
  // Dihitung per titik kode agar satu emoji tidak dianggap dua huruf.
  return Array.from(cleanNickname(name)).length > NICKNAME_MAX_LENGTH ? 'UNKNOWN' : null
}
