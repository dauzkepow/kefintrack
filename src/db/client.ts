/** Koneksi database aplikasi (expo-sqlite) dan penyiapannya saat aplikasi mulai. */
import { drizzle } from 'drizzle-orm/expo-sqlite'
import { migrate } from 'drizzle-orm/expo-sqlite/migrator'
import { openDatabaseSync } from 'expo-sqlite'

import { seedDefaultCategories } from '@/db/seed'
import migrations from '@drizzle/migrations'

const DATABASE_NAME = 'kefintrack.db'

// Pendengar perubahan wajib aktif agar `useLiveQuery` memperbarui layar.
const sqlite = openDatabaseSync(DATABASE_NAME, { enableChangeListener: true })

/** Database aplikasi, diteruskan sebagai parameter pertama ke service. */
export const db = drizzle(sqlite)

/**
 * Menyiapkan database sebelum dipakai: menjalankan migrasi yang belum jalan,
 * menyalakan foreign key, lalu mengisi kategori bawaan. Aman dipanggil ulang.
 *
 * @returns selesai bila database siap.
 * @throws error dari SQLite bila salah satu langkah gagal; data lama tidak dihapus.
 */
export async function prepareDatabase(): Promise<void> {
  // Migrasi yang menyusun ulang tabel butuh foreign key mati, dan PRAGMA di dalam
  // transaksi migrasi diabaikan SQLite. Dimatikan di sini karena saat "Coba lagi"
  // koneksi yang sama bisa masih menyala.
  sqlite.execSync('PRAGMA foreign_keys = OFF')
  await migrate(db, migrations)
  sqlite.execSync('PRAGMA foreign_keys = ON')
  seedDefaultCategories(db)
}
