/** Rute kelola kategori (L-09); isinya di features/kategori. */
import { useLocalSearchParams } from 'expo-router'

import { CategoryManager } from '@/features/kategori/category-manager'

/**
 * Menampilkan kelola kategori; alamat tanpa jenis yang dikenal membuka Pengeluaran.
 * Tanpa props.
 *
 * @returns layar kelola kategori.
 */
export default function CategoriesScreen() {
  const { type } = useLocalSearchParams<{ type?: string }>()
  return <CategoryManager initialType={type === 'income' ? 'income' : 'expense'} />
}
