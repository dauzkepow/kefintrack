/** Test migrasi asli dan isi kategori bawaan memakai SQLite di memori. */
import Database from 'better-sqlite3'
import { asc, eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'

import { categories, settings, transactions } from '@/db/schema'
import { seedDefaultCategories } from '@/db/seed'

const validTransaction = {
  type: 'expense',
  amount: 999_999_999_999,
  occurredAt: 1_766_000_000_000,
  source: 'manual',
  createdAt: 1_766_000_000_000,
} as const

/**
 * Membuat database baru di memori dengan migrasi dari folder `drizzle/`.
 *
 * @returns database Drizzle kosong dengan foreign key menyala, seperti di HP.
 */
function createTestDatabase() {
  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  const db = drizzle(sqlite)
  migrate(db, { migrationsFolder: 'drizzle' })
  return db
}

/**
 * Membaca nama kategori satu jenis sesuai urutan dimasukkan.
 *
 * @param db database test.
 * @param type jenis kategori.
 * @returns daftar nama.
 */
function categoryNames(db: ReturnType<typeof createTestDatabase>, type: 'income' | 'expense') {
  return db
    .select()
    .from(categories)
    .where(eq(categories.type, type))
    .orderBy(asc(categories.id))
    .all()
    .map((category) => category.name)
}

it('mengisi semua kategori bawaan dari PRD', () => {
  const db = createTestDatabase()

  seedDefaultCategories(db)

  expect(categoryNames(db, 'expense')).toEqual([
    'Makan dan minum',
    'Belanja',
    'Transportasi',
    'Tagihan',
    'Kesehatan',
    'Biaya admin',
    'Lainnya',
  ])
  expect(categoryNames(db, 'income')).toEqual(['Gaji', 'Bonus', 'Lainnya'])
})

it('menandai kategori yang tidak bisa dihapus dan menyimpan nama pembanding', () => {
  const db = createTestDatabase()

  seedDefaultCategories(db)

  const protectedRows = db
    .select()
    .from(categories)
    .all()
    .filter((category) => category.systemKey !== null)
    .map(({ type, nameKey, systemKey }) => ({ type, nameKey, systemKey }))
  expect(protectedRows).toEqual([
    { type: 'expense', nameKey: 'biaya admin', systemKey: 'admin_fee' },
    { type: 'expense', nameKey: 'lainnya', systemKey: 'other' },
    { type: 'income', nameKey: 'lainnya', systemKey: 'other' },
  ])
})

it('tidak menggandakan kategori saat dijalankan ulang', () => {
  const db = createTestDatabase()

  seedDefaultCategories(db)
  seedDefaultCategories(db)

  expect(db.select().from(categories).all()).toHaveLength(10)
})

it('tidak menyisakan isian sebagian saat gagal di tengah, lalu lengkap saat diulang', () => {
  const db = createTestDatabase()
  // RAISE(FAIL) membiarkan baris sebelumnya, jadi hanya transaksi milik seed yang membatalkannya.
  db.run(sql`CREATE TRIGGER gagal_di_tengah BEFORE INSERT ON categories
    WHEN NEW.name = 'Gaji' BEGIN SELECT RAISE(FAIL, 'gagal di tengah'); END`)

  expect(() => seedDefaultCategories(db)).toThrow()
  expect(db.select().from(categories).all()).toHaveLength(0)

  db.run(sql`DROP TRIGGER gagal_di_tengah`)
  seedDefaultCategories(db)

  expect(db.select().from(categories).all()).toHaveLength(10)
})

it('tidak memunculkan lagi kategori bawaan yang sudah dihapus atau diganti nama', () => {
  const db = createTestDatabase()
  seedDefaultCategories(db)
  db.delete(categories).where(eq(categories.nameKey, 'belanja')).run()
  db.update(categories)
    .set({ name: 'Upah', nameKey: 'upah' })
    .where(eq(categories.nameKey, 'gaji'))
    .run()

  seedDefaultCategories(db)

  expect(categoryNames(db, 'expense')).not.toContain('Belanja')
  expect(categoryNames(db, 'income')).toEqual(['Upah', 'Bonus', 'Lainnya'])
})

it('menolak nama kategori yang sama pada satu jenis', () => {
  const db = createTestDatabase()
  seedDefaultCategories(db)
  const duplicate = { name: 'GAJI', nameKey: 'gaji', type: 'income' } as const

  expect(() => db.insert(categories).values(duplicate).run()).toThrow()
})

it('menyimpan nominal terbesar dan mengisi biaya 0 bila tidak diberikan', () => {
  const db = createTestDatabase()

  db.insert(transactions).values(validTransaction).run()

  expect(db.select().from(transactions).get()).toMatchObject({ amount: 999_999_999_999, fee: 0 })
})

it('menolak transaksi dengan kategori yang tidak ada', () => {
  const db = createTestDatabase()
  const orphan = { ...validTransaction, categoryId: 99 }

  expect(() => db.insert(transactions).values(orphan).run()).toThrow()
})

it('menyediakan tabel pengaturan dengan kunci unik', () => {
  const db = createTestDatabase()
  const nickname = { key: 'nickname', value: 'Bayu' }

  db.insert(settings).values(nickname).run()

  expect(() => db.insert(settings).values(nickname).run()).toThrow()
})
