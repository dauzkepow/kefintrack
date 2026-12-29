/** Aturan nama kategori yang boleh disimpan (PRD F-01.10). Fungsi murni. */
import { CATEGORY_NAME_MAX_LENGTH, cleanCategoryName, toNameKey } from '@/lib/category-name'
import type { ErrorCode } from '@/lib/errors'

/**
 * Memeriksa nama kategori: terisi, maksimal 30 karakter, dan belum dipakai.
 *
 * @param name nama dari isian.
 * @param takenNames nama kategori lain pada jenis yang sama.
 * @returns kode error, atau `null` bila sah.
 */
export function validateCategoryName(
  name: string,
  takenNames: readonly string[],
): ErrorCode | null {
  const nameKey = toNameKey(name)
  if (!nameKey) return 'CATEGORY_NAME_REQUIRED'
  // API.md belum punya kode nama kepanjangan; di layar sudah dicegah lewat `maxLength`.
  // Dihitung per titik kode agar satu emoji tidak dianggap dua huruf.
  if (Array.from(cleanCategoryName(name)).length > CATEGORY_NAME_MAX_LENGTH) return 'UNKNOWN'
  return takenNames.some((taken) => toNameKey(taken) === nameKey) ? 'CATEGORY_NAME_TAKEN' : null
}
