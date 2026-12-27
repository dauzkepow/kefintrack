/**
 * Test upgrade database berisi data: `client.ts` asli, migrator expo asli, dan
 * `drizzle/migrations.js` asli di atas SQLite di memori.
 */
import Database from 'better-sqlite3'

import { prepareDatabase } from '@/db/client'
import migrations from '@drizzle/migrations'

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

// Pola drizzle-kit saat menyusun ulang tabel yang dirujuk tabel lain.
const REBUILD_CATEGORIES = [
  'PRAGMA foreign_keys=OFF;',
  'CREATE TABLE `__new_categories` (`id` integer PRIMARY KEY NOT NULL, `name` text NOT NULL, `name_key` text NOT NULL, `type` text NOT NULL, `system_key` text);',
  'INSERT INTO `__new_categories` SELECT * FROM `categories`;',
  'DROP TABLE `categories`;',
  'ALTER TABLE `__new_categories` RENAME TO `categories`;',
  'PRAGMA foreign_keys=ON;',
].join('--> statement-breakpoint\n')

const bundle = migrations as {
  journal: { entries: { idx: number; when: number; tag: string; breakpoints: boolean }[] }
  migrations: Record<string, string>
}

/**
 * Menambahkan satu migrasi tiruan sesudah migrasi terakhir, seperti pembaruan aplikasi.
 *
 * @param sql isi migrasi.
 */
function addMigration(sql: string) {
  const { entries } = bundle.journal
  const idx = entries.length
  const when = entries[idx - 1].when + 1
  entries.push({ idx, when, tag: `uji_${idx}`, breakpoints: true })
  bundle.migrations[`m${String(idx).padStart(4, '0')}`] = sql
}

/** Menyisipkan satu pengeluaran dengan kategori `categoryId`. */
const insertExpense = (categoryId: number) =>
  sqlite.exec(
    `INSERT INTO transactions (type, amount, occurred_at, category_id, source, created_at)
     VALUES ('expense', 5000, 1, ${categoryId}, 'manual', 1)`,
  )

it('menyusun ulang kategori pada database berisi data, juga setelah sempat gagal', async () => {
  await prepareDatabase()
  insertExpense(1)

  addMigration('SELECT * FROM `tabel_tidak_ada`;')
  await expect(prepareDatabase()).rejects.toThrow()

  // Pembaruan yang memperbaiki migrasi rusak, lalu "Coba lagi" di koneksi yang sama.
  bundle.migrations[`m${String(bundle.journal.entries.length - 1).padStart(4, '0')}`] =
    REBUILD_CATEGORIES
  await prepareDatabase()

  expect(sqlite.pragma('foreign_keys')).toEqual([{ foreign_keys: 1 }])
  expect(() => insertExpense(999)).toThrow('FOREIGN KEY')
})
