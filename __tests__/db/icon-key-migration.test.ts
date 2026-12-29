/** Test upgrade kolom `icon_key`: kategori lama yang sudah berisi mendapat penanda ikonnya. */
import Database from 'better-sqlite3'
import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/better-sqlite3'

import { DEFAULT_CATEGORIES } from '@/constants/default-categories'
import { prepareDatabase } from '@/db/client'
import { toNameKey } from '@/lib/category-name'
import migrations from '@drizzle/migrations'

// Seed versi sekarang memakai kolom yang belum ada di skema versi lama.
jest.mock('@/db/seed', () => ({ seedDefaultCategories: jest.fn() }))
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

// Koneksi yang sama dibungkus Drizzle, hanya untuk membaca hasil query di test.
const db = drizzle(sqlite)

const bundle = migrations as { journal: { entries: { tag: string }[] } }

it('mengisi penanda ikon kategori bawaan tanpa mengubah data lain', async () => {
  const allEntries = bundle.journal.entries
  bundle.journal.entries = allEntries.slice(0, 2)
  await prepareDatabase()
  for (const category of DEFAULT_CATEGORIES) {
    const systemKey = 'systemKey' in category ? category.systemKey : null
    db.run(
      sql`INSERT INTO categories (name, name_key, type, system_key)
          VALUES (${category.name}, ${toNameKey(category.name)}, ${category.type}, ${systemKey})`,
    )
  }
  const readOld = () => db.all(sql`SELECT id, name, name_key, type, system_key FROM categories`)
  const before = readOld()

  bundle.journal.entries = allEntries
  await prepareDatabase()

  expect(readOld()).toEqual(before)
  const icons = db.all(sql`SELECT type, name, icon_key AS iconKey FROM categories ORDER BY id`)
  expect(icons).toEqual(
    DEFAULT_CATEGORIES.map((category) => ({
      type: category.type,
      name: category.name,
      iconKey: 'iconKey' in category ? category.iconKey : null,
    })),
  )
})
