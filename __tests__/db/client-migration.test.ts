/**
 * Test upgrade database berisi data: `client.ts` asli, migrator expo asli, dan
 * `drizzle/migrations.js` asli di atas SQLite di memori.
 */
import Database from 'better-sqlite3'
import { readdirSync, readFileSync } from 'node:fs'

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
  'CREATE TABLE `__new_categories` (`id` integer PRIMARY KEY NOT NULL, `name` text NOT NULL, `name_key` text NOT NULL, `type` text NOT NULL, `system_key` text, `icon_key` text);',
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
 * Membuat kunci satu migrasi di `drizzle/migrations.js`, sama dengan yang dicari migrator.
 *
 * @param idx nomor urut migrasi di jurnal.
 * @returns kunci seperti `m0000`.
 */
const toMigrationKey = (idx: number) => `m${String(idx).padStart(4, '0')}`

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
  bundle.migrations[toMigrationKey(idx)] = sql
}

/** Menyisipkan satu pengeluaran dengan kategori `categoryId`. */
const insertExpense = (categoryId: number) =>
  sqlite.exec(
    `INSERT INTO transactions (type, amount, occurred_at, category_id, source, created_at)
     VALUES ('expense', 5000, 1, ${categoryId}, 'manual', 1)`,
  )

// Harus di atas test berikutnya, yang menambah migrasi tiruan ke bundel.
it('membundel setiap migrasi di folder drizzle/ dengan isi yang sama', () => {
  const sqlFiles = readdirSync('drizzle').filter((file) => file.endsWith('.sql'))
  const { entries } = bundle.journal

  expect(entries.map(({ tag }) => `${tag}.sql`)).toEqual(sqlFiles.sort())
  expect(Object.keys(bundle.migrations)).toEqual(entries.map(({ idx }) => toMigrationKey(idx)))
  for (const { idx, tag } of entries) {
    expect(bundle.migrations[toMigrationKey(idx)]).toBe(readFileSync(`drizzle/${tag}.sql`, 'utf8'))
  }
})

it('menyusun ulang kategori pada database berisi data, juga setelah sempat gagal', async () => {
  await prepareDatabase()
  insertExpense(1)

  addMigration('SELECT * FROM `tabel_tidak_ada`;')
  await expect(prepareDatabase()).rejects.toThrow()

  // Pembaruan yang memperbaiki migrasi rusak, lalu "Coba lagi" di koneksi yang sama.
  bundle.migrations[toMigrationKey(bundle.journal.entries.length - 1)] = REBUILD_CATEGORIES
  await prepareDatabase()

  expect(sqlite.pragma('foreign_keys')).toEqual([{ foreign_keys: 1 }])
  expect(() => insertExpense(999)).toThrow('FOREIGN KEY')
})
