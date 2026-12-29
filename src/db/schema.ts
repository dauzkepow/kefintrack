/** Skema tabel SQLite (ARCHITECTURE bagian 4). Perubahan hanya lewat migrasi baru. */
import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

import { CATEGORY_ICON_KEYS, CATEGORY_SYSTEM_KEYS, CATEGORY_TYPES } from '@/lib/category-types'
import { TRANSACTION_SOURCES, TRANSACTION_TYPES } from '@/lib/transaction-types'

/** Kategori pemasukan dan pengeluaran. `systemKey` yang terisi menandai kategori tak terhapus. */
export const categories = sqliteTable(
  'categories',
  {
    // AUTOINCREMENT: form yang masih menunjuk id terhapus tidak boleh mengenai kategori baru.
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    nameKey: text('name_key').notNull(),
    type: text('type', { enum: CATEGORY_TYPES }).notNull(),
    systemKey: text('system_key', { enum: CATEGORY_SYSTEM_KEYS }),
    // Terisi hanya untuk kategori bawaan tanpa penanda sistem.
    iconKey: text('icon_key', { enum: CATEGORY_ICON_KEYS }),
  },
  (table) => [uniqueIndex('categories_type_name_key_unique').on(table.type, table.nameKey)],
)

/** Satu catatan uang. Nominal dalam rupiah bulat, waktu dalam epoch milidetik. */
export const transactions = sqliteTable(
  'transactions',
  {
    // AUTOINCREMENT: id transaksi yang sudah dihapus tidak pernah dipakai lagi.
    id: integer('id').primaryKey({ autoIncrement: true }),
    type: text('type', { enum: TRANSACTION_TYPES }).notNull(),
    amount: integer('amount').notNull(),
    fee: integer('fee').notNull().default(0),
    occurredAt: integer('occurred_at').notNull(),
    // Kosong hanya untuk pindah uang.
    categoryId: integer('category_id').references(() => categories.id),
    store: text('store'),
    note: text('note'),
    source: text('source', { enum: TRANSACTION_SOURCES }).notNull(),
    photoFile: text('photo_file'),
    createdAt: integer('created_at').notNull(),
  },
  (table) => [index('transactions_occurred_at_index').on(table.occurredAt)],
)

/** Pengaturan tidak rahasia berbentuk pasangan kunci dan nilai. Rahasia disimpan di SecureStore. */
export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
})
