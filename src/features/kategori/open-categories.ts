/** Alamat layar kelola kategori. */
import { router } from 'expo-router'

import type { CategoryType } from '@/lib/category-types'

/**
 * Membuka kelola kategori. `navigate`, bukan `push`, agar ketuk ganda tidak menumpuk layar.
 *
 * @param type jenis yang tampil pertama.
 * @returns tanpa nilai. Efek samping: navigasi.
 */
export function openCategories(type: CategoryType): void {
  router.navigate({ pathname: '/kategori', params: { type } })
}
