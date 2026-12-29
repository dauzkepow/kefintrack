/**
 * Test upgrade `categories.id` ke AUTOINCREMENT: database dibuat dengan tiga migrasi pertama,
 * diisi data, lalu dimigrasi lewat `client.ts` asli seperti saat aplikasi diperbarui.
 */
import Database from 'better-sqlite3'
import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/better-sqlite3'

import { prepareDatabase } from '@/db/client'
import migrations from '@drizzle/migrations'

// Kategori diisi test ini sendiri, dengan id berlubang.
jest.mock('@/db/seed', () => ({ seedDefaultCategories: jest.fn() }))
// Hanya koneksinya yang ditiru, supaya perilaku foreign key dan transaksi tetap asli.
jest.mock('expo-sqlite', () => {
  const MemoryDatabase = jest.requireActual('better-sqlite3')
  const connection = new MemoryDatabase(':memory:')
  connection.execSync = (source: string) => connection.exec(source)
  return { openDatabaseSync: () => connection }
})
jest.mock('drizzle-orm/expo-sqlite', () => jest.requireActual('drizzle-orm/better-sqlite3'))

const sqlite = jest
  .requireMock<{ openDatabaseSync: () => Database }>('expo-sqlite')
  .openDatabaseSync()

const bundle = migrations as {
  journal: { entries: { tag: string }[] }
  migrations: Record<string, string>
}
const allEntries = bundle.journal.entries
const autoincrementSql = bundle.migrations.m0003

// Koneksi yang sama dibungkus Drizzle, hanya untuk membaca hasil query di test.
const db = drizzle(sqlite)

/** Membaca semua kategori, semua kolom, urut id. */
const readCategories = () => db.all(sql`SELECT * FROM categories ORDER BY id`)

/** Membaca semua transaksi, semua kolom, urut id. */
const readTransactions = () => db.all(sql`SELECT * FROM transactions ORDER BY id`)

/** Membaca pernyataan pembuat tabel atau index bernama `name`. */
const readDefinition = (name: string) =>
  db.get<{ sql: string }>(sql`SELECT sql FROM sqlite_master WHERE name = ${name}`).sql

/**
 * Menyisipkan satu kategori pengeluaran tanpa menentukan id.
 *
 * @param name nama, sekaligus kunci namanya.
 * @returns id yang diberikan database.
 */
const insertCategory = (name: string) =>
  Number(
    db.run(sql`INSERT INTO categories (name, name_key, type) VALUES (${name}, ${name}, 'expense')`)
      .lastInsertRowid,
  )

beforeAll(async () => {
  // Kondisi aplikasi versi sebelumnya: bundel hanya berisi tiga migrasi pertama.
  bundle.journal.entries = allEntries.slice(0, 3)
  await prepareDatabase()
  sqlite.exec(`
    INSERT INTO categories VALUES
      (1, 'Lainnya', 'lainnya', 'expense', 'other', NULL),
      (4, 'Belanja', 'belanja', 'expense', NULL, 'shopping'),
      (11, 'Hobi', 'hobi', 'expense', NULL, NULL);
    INSERT INTO transactions (id, type, amount, occurred_at, category_id, source, created_at)
    VALUES (2, 'expense', 5000, 1, 4, 'manual', 1), (5, 'expense', 7000, 2, 11, 'manual', 2),
      (6, 'transfer', 9000, 3, NULL, 'manual', 3);
  `)
})

it('tidak mengubah data lama bila migrasi gagal di tengah jalan', async () => {
  const before = [readCategories(), readTransactions()]
  bundle.journal.entries = allEntries
  // Gagal sesudah tabel lama dibuang: keadaan paling berbahaya.
  bundle.migrations.m0003 = `${autoincrementSql}--> statement-breakpoint\nSELECT * FROM tidak_ada;`

  await expect(prepareDatabase()).rejects.toThrow()

  expect([readCategories(), readTransactions()]).toEqual(before)
  expect(readDefinition('categories')).not.toContain('AUTOINCREMENT')
})

it('menyalin kategori, id, dan relasi transaksi secara utuh', async () => {
  const categoriesBefore = readCategories()
  const transactionsBefore = readTransactions()
  bundle.journal.entries = allEntries
  bundle.migrations.m0003 = autoincrementSql

  await prepareDatabase()

  expect(categoriesBefore).toHaveLength(3)
  expect(readCategories()).toEqual(categoriesBefore)
  expect(readTransactions()).toEqual(transactionsBefore)
  expect(readDefinition('categories')).toContain('AUTOINCREMENT')
  expect(readDefinition('categories_type_name_key_unique')).toContain('UNIQUE')
  expect(sqlite.pragma('foreign_key_check')).toEqual([])
  expect(sqlite.pragma('foreign_keys')).toEqual([{ foreign_keys: 1 }])
  expect(() => sqlite.exec('DELETE FROM categories WHERE id = 4')).toThrow('FOREIGN KEY')
})

it('tidak memakai lagi id yang dihapus, termasuk id dari sebelum migrasi', () => {
  sqlite.exec('DELETE FROM transactions; DELETE FROM categories WHERE id = 11')
  const firstId = insertCategory('zakat')
  expect(firstId).toBe(12)

  sqlite.exec('DELETE FROM categories')
  expect(insertCategory('sewa')).toBe(13)
})
