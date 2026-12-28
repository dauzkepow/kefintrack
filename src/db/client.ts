/** Koneksi database aplikasi (expo-sqlite) dan penyiapannya saat aplikasi mulai. */
import { drizzle } from 'drizzle-orm/expo-sqlite'
import { migrate } from 'drizzle-orm/expo-sqlite/migrator'
import { openDatabaseSync } from 'expo-sqlite'

import { seedDefaultCategories } from '@/db/seed'
import migrations from '@drizzle/migrations'

const DATABASE_NAME = 'kefintrack.db'

/**
 * Membuka file database dan membungkusnya dengan Drizzle.
 *
 * @returns `sqlite` koneksi mentah untuk PRAGMA, dan `db` database Drizzle.
 * @throws error dari SQLite bila file tidak bisa dibuka.
 */
function openConnection() {
  // Pendengar perubahan wajib aktif agar `useLiveQuery` memperbarui layar.
  const sqlite = openDatabaseSync(DATABASE_NAME, { enableChangeListener: true })
  return { sqlite, db: drizzle(sqlite) }
}

// Dibuka saat pertama dipakai, bukan saat modul diimpor, agar gagal buka bisa ditangkap
// layar "Coba lagi". Hanya diisi sekali, sesudah berhasil.
let openedConnection: ReturnType<typeof openConnection> | undefined

/**
 * Mengambil koneksi bersama, dan membukanya bila belum ada.
 *
 * @returns koneksi yang sama pada setiap panggilan.
 * @throws error dari SQLite bila file tidak bisa dibuka; panggilan berikutnya mencoba lagi.
 */
function getConnection() {
  openedConnection ??= openConnection()
  return openedConnection
}

/**
 * Mengambil database aplikasi, diteruskan sebagai parameter pertama ke service.
 * Dipanggil sesudah `prepareDatabase` berhasil.
 *
 * @returns database Drizzle.
 * @throws error dari SQLite bila file tidak bisa dibuka.
 */
export function getDatabase() {
  return getConnection().db
}

/**
 * Menyiapkan database sebelum dipakai: membuka file, menjalankan migrasi yang belum jalan,
 * menyalakan foreign key, lalu mengisi kategori bawaan. Aman dipanggil ulang.
 *
 * @returns selesai bila database siap.
 * @throws error dari SQLite bila salah satu langkah gagal; data lama tidak dihapus.
 */
export async function prepareDatabase(): Promise<void> {
  const { sqlite, db } = getConnection()

  // Migrasi yang menyusun ulang tabel butuh foreign key mati, dan PRAGMA di dalam
  // transaksi migrasi diabaikan SQLite. Dimatikan di sini karena saat "Coba lagi"
  // koneksi yang sama bisa masih menyala.
  sqlite.execSync('PRAGMA foreign_keys = OFF')
  await migrate(db, migrations)
  sqlite.execSync('PRAGMA foreign_keys = ON')
  seedDefaultCategories(db)
}
