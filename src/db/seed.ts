/** Pengisian kategori bawaan pada database baru. */
import { DEFAULT_CATEGORIES } from '@/constants/default-categories'
import { categories } from '@/db/schema'
import type { AppDatabase } from '@/db/types'
import { toNameKey } from '@/lib/category-name'

/**
 * Mengisi kategori bawaan satu kali, yaitu hanya saat tabel kategori masih kosong.
 * Tabel tidak bisa kosong lagi sesudahnya karena "Lainnya" tidak bisa dihapus, sehingga
 * kategori bawaan yang dihapus atau diganti nama pengguna tidak muncul kembali.
 *
 * @param db database yang sudah dimigrasi.
 * @returns tidak ada; efek samping: menambah baris di `categories`.
 */
export function seedDefaultCategories(db: AppDatabase): void {
  // Cek dan isi dalam satu transaksi agar tidak pernah terisi sebagian.
  db.transaction((tx) => {
    const existing = tx.select({ id: categories.id }).from(categories).limit(1).all()
    if (existing.length > 0) return

    const rows = DEFAULT_CATEGORIES.map((category) => ({
      ...category,
      nameKey: toNameKey(category.name),
    }))
    tx.insert(categories).values(rows).run()
  })
}
