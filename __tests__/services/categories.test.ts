/** Test service kategori memakai SQLite di memori dengan migrasi asli. */
import Database from 'better-sqlite3'
import { and, eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'

import { categories } from '@/db/schema'
import { seedDefaultCategories } from '@/db/seed'
import type { AppDatabase } from '@/db/types'
import type { CategoryType } from '@/lib/category-types'
import {
  createCategory,
  deleteCategory,
  listCategories,
  renameCategory,
} from '@/services/categories'
import { createTransaction, listTransactions } from '@/services/transactions'

let sqlite: Database
let db: AppDatabase

beforeEach(() => {
  sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  const connection = drizzle(sqlite)
  migrate(connection, { migrationsFolder: 'drizzle' })
  db = connection
  seedDefaultCategories(db)
})

afterEach(() => sqlite.close())

/** Mencari kategori menurut jenis dan nama. */
const find = (type: CategoryType, name: string) =>
  db
    .select()
    .from(categories)
    .where(and(eq(categories.type, type), eq(categories.name, name)))
    .get()!

/** Nama semua kategori satu jenis. */
const names = async (type: CategoryType) =>
  (await listCategories(db, type)).map((category) => category.name)

/** Menyimpan satu pengeluaran di kategori tertentu. */
const spend = (categoryId: number, amount = 5_000) =>
  createTransaction(db, {
    type: 'expense',
    amount,
    occurredAt: 1_000,
    source: 'manual',
    categoryId,
  })

it('mengambil kategori sesuai jenis, berurutan seperti bawaan', async () => {
  expect(await names('income')).toEqual(['Gaji', 'Bonus', 'Lainnya'])
})

it('melempar DB_READ_FAILED saat database tidak bisa dibaca', async () => {
  sqlite.exec('ALTER TABLE categories RENAME TO hidden')

  await expect(listCategories(db, 'expense')).rejects.toMatchObject({ code: 'DB_READ_FAILED' })
})

it('menambah kategori dengan nama yang dirapikan', async () => {
  const id = await createCategory(db, 'expense', '  Jajan \u200B  anak ')

  expect(db.select().from(categories).where(eq(categories.id, id)).get()).toMatchObject({
    name: 'Jajan anak',
    nameKey: 'jajan anak',
    type: 'expense',
    systemKey: null,
    iconKey: null,
  })
})

it('membolehkan nama yang sama pada jenis lain', async () => {
  await createCategory(db, 'income', 'Belanja')

  expect(await names('income')).toContain('Belanja')
})

it.each([
  ['', 'CATEGORY_NAME_REQUIRED'],
  ['\u200B ', 'CATEGORY_NAME_REQUIRED'],
  ['bElAnJa', 'CATEGORY_NAME_TAKEN'],
  [' Makan  dan\u00A0minum ', 'CATEGORY_NAME_TAKEN'],
  ['Lain\u200Dnya', 'CATEGORY_NAME_TAKEN'],
  ['a'.repeat(31), 'UNKNOWN'],
])('menolak tambah %j dengan %s tanpa menulis apa pun', async (name, code) => {
  await expect(createCategory(db, 'expense', name)).rejects.toMatchObject({ code })

  expect(await names('expense')).toHaveLength(7)
})

it('mengganti nama, mempertahankan ikon, dan membolehkan hanya beda huruf besar', async () => {
  const { id } = find('expense', 'Belanja')

  await renameCategory(db, id, 'BELANJA')
  await renameCategory(db, id, 'Kebutuhan rumah')

  expect(db.select().from(categories).where(eq(categories.id, id)).get()).toMatchObject({
    name: 'Kebutuhan rumah',
    nameKey: 'kebutuhan rumah',
    iconKey: 'shopping',
    systemKey: null,
  })
})

it('menolak ganti nama menjadi nama kategori lain', async () => {
  const { id } = find('expense', 'Belanja')

  await expect(renameCategory(db, id, 'tagihan ')).rejects.toMatchObject({
    code: 'CATEGORY_NAME_TAKEN',
  })
  expect(find('expense', 'Belanja').id).toBe(id)
})

it.each(['expense', 'income'] as const)(
  'menolak ganti nama dan hapus "Lainnya" (%s)',
  async (type) => {
    const { id } = find(type, 'Lainnya')

    await expect(renameCategory(db, id, 'Sisa')).rejects.toMatchObject({
      code: 'CATEGORY_PROTECTED',
    })
    await expect(deleteCategory(db, id)).rejects.toMatchObject({ code: 'CATEGORY_PROTECTED' })
    expect(find(type, 'Lainnya').id).toBe(id)
  },
)

it('membolehkan ganti nama "Biaya admin" tetapi menolak menghapusnya', async () => {
  const { id } = find('expense', 'Biaya admin')

  await renameCategory(db, id, 'Potongan bank')

  await expect(deleteCategory(db, id)).rejects.toMatchObject({ code: 'CATEGORY_PROTECTED' })
  expect(find('expense', 'Potongan bank')).toMatchObject({ id, systemKey: 'admin_fee' })
})

it('memindahkan transaksi ke "Lainnya" sejenis saat kategori dihapus', async () => {
  const shopping = find('expense', 'Belanja').id
  const bills = find('expense', 'Tagihan').id
  await spend(shopping, 1_000)
  await spend(shopping, 2_000)
  await spend(bills, 3_000)

  await deleteCategory(db, shopping)

  const rows = await listTransactions(db)
  expect(rows.map((row) => [row.amount, row.categoryName])).toEqual([
    [3_000, 'Tagihan'],
    [2_000, 'Lainnya'],
    [1_000, 'Lainnya'],
  ])
  expect(await names('expense')).not.toContain('Belanja')
})

it('memindahkan transaksi pemasukan ke "Lainnya" milik pemasukan', async () => {
  const salary = find('income', 'Gaji').id
  await createTransaction(db, {
    type: 'income',
    amount: 9_000,
    occurredAt: 1_000,
    source: 'manual',
    categoryId: salary,
  })

  await deleteCategory(db, salary)

  expect((await listTransactions(db))[0].categoryId).toBe(find('income', 'Lainnya').id)
})

it('tidak memindahkan apa pun bila penghapusan gagal di tengah jalan', async () => {
  const shopping = find('expense', 'Belanja').id
  await spend(shopping)
  db.run(sql`CREATE TRIGGER tolak_hapus BEFORE DELETE ON categories
    BEGIN SELECT RAISE(ABORT, 'gagal'); END`)

  await expect(deleteCategory(db, shopping)).rejects.toMatchObject({ code: 'DB_WRITE_FAILED' })

  expect((await listTransactions(db))[0].categoryName).toBe('Belanja')
})

it('menganggap hapus kategori yang sudah tidak ada bukan error', async () => {
  await expect(deleteCategory(db, 999)).resolves.toBeUndefined()
})

it('melempar DB_WRITE_FAILED saat ganti nama kategori yang sudah tidak ada', async () => {
  await expect(renameCategory(db, 999, 'Baru')).rejects.toMatchObject({ code: 'DB_WRITE_FAILED' })
})
