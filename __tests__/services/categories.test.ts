/** Test baca kategori memakai SQLite di memori dengan migrasi asli. */
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'

import { seedDefaultCategories } from '@/db/seed'
import { listCategories } from '@/services/categories'

/**
 * Membuat database kosong di memori dengan kategori bawaan.
 *
 * @returns koneksi mentah dan database Drizzle.
 */
function createDatabase() {
  const sqlite = new Database(':memory:')
  const db = drizzle(sqlite)
  migrate(db, { migrationsFolder: 'drizzle' })
  seedDefaultCategories(db)
  return { sqlite, db }
}

it('mengambil kategori sesuai jenis, berurutan seperti bawaan', async () => {
  const { sqlite, db } = createDatabase()

  const names = (await listCategories(db, 'income')).map((category) => category.name)

  expect(names).toEqual(['Gaji', 'Bonus', 'Lainnya'])
  sqlite.close()
})

it('melempar DB_READ_FAILED saat database tidak bisa dibaca', async () => {
  const { sqlite, db } = createDatabase()
  sqlite.close()

  await expect(listCategories(db, 'expense')).rejects.toMatchObject({ code: 'DB_READ_FAILED' })
})
