/**
 * Test upgrade ke AUTOINCREMENT: database dibuat hanya dengan migrasi pertama, diisi data,
 * lalu dimigrasi lewat `client.ts` asli seperti saat aplikasi diperbarui.
 */
import Database from 'better-sqlite3'
import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/better-sqlite3'

import { prepareDatabase } from '@/db/client'
import migrations from '@drizzle/migrations'

// Seed versi sekarang memakai kolom yang belum ada di skema versi lama, jadi tidak dijalankan;
// kategori diisi test ini dengan SQL versi lama.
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
const autoincrementSql = bundle.migrations.m0001

// Koneksi yang sama dibungkus Drizzle, hanya untuk membaca hasil query di test.
const db = drizzle(sqlite)

/** Membaca semua transaksi, semua kolom, urut id. */
const readTransactions = () => db.all(sql`SELECT * FROM transactions ORDER BY id`)

/** Membaca pernyataan pembuat tabel atau index bernama `name`. */
const readDefinition = (name: string) =>
  db.get<{ sql: string }>(sql`SELECT sql FROM sqlite_master WHERE name = ${name}`).sql

/**
 * Menyisipkan satu pengeluaran tanpa menentukan id.
 *
 * @returns id yang diberikan database.
 */
const insertExpense = () =>
  Number(
    db.run(
      sql`INSERT INTO transactions (type, amount, occurred_at, category_id, source, created_at)
          VALUES ('expense', 5000, 1, 1, 'manual', 1)`,
    ).lastInsertRowid,
  )

beforeAll(async () => {
  // Kondisi aplikasi versi lama: bundel hanya berisi migrasi pertama.
  bundle.journal.entries = allEntries.slice(0, 1)
  await prepareDatabase()
  sqlite.exec(
    `INSERT INTO categories (id, name, name_key, type) VALUES (1, 'Toko', 'toko', 'expense')`,
  )
  // Id berlubang, semua kolom terisi, dan pindah uang tanpa kategori.
  sqlite.exec(`
    INSERT INTO transactions VALUES
      (3, 'expense', 999999999999, 0, 1766000000000, 1, 'Toko A', 'catatan', 'scan', 'a.jpg', 1),
      (7, 'transfer', 50000, 2500, 1766000000001, NULL, NULL, NULL, 'manual', NULL, 2)
  `)
})

it('tidak mengubah data lama bila migrasi gagal di tengah jalan', async () => {
  const before = readTransactions()
  bundle.journal.entries = allEntries
  // Gagal sesudah tabel lama dibuang: keadaan paling berbahaya.
  bundle.migrations.m0001 = `${autoincrementSql}--> statement-breakpoint\nSELECT * FROM tidak_ada;`

  await expect(prepareDatabase()).rejects.toThrow()

  expect(readTransactions()).toEqual(before)
  expect(readDefinition('transactions')).not.toContain('AUTOINCREMENT')
})

it('menyalin data lama secara utuh dan membuat index lagi', async () => {
  const before = readTransactions()
  bundle.journal.entries = allEntries
  bundle.migrations.m0001 = autoincrementSql

  await prepareDatabase()

  expect(before).toHaveLength(2)
  expect(readTransactions()).toEqual(before)
  expect(readDefinition('transactions')).toContain('AUTOINCREMENT')
  expect(readDefinition('transactions_occurred_at_index')).toContain('`occurred_at`')
  expect(sqlite.pragma('foreign_key_check')).toEqual([])
  expect(sqlite.pragma('foreign_keys')).toEqual([{ foreign_keys: 1 }])
})

it('tidak memakai lagi id yang dihapus, termasuk id dari sebelum migrasi', () => {
  sqlite.exec('DELETE FROM transactions WHERE id = 7')
  const firstId = insertExpense()
  expect(firstId).toBe(8)

  sqlite.exec('DELETE FROM transactions')
  expect(insertExpense()).toBe(9)
})
