/** Skema tabel SQLite (ARCHITECTURE bagian 4). Perubahan hanya lewat migrasi baru. */
import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

/** Kategori pemasukan dan pengeluaran. `systemKey` yang terisi menandai kategori tak terhapus. */
export const categories = sqliteTable(
  'categories',
  {
    id: integer('id').primaryKey(),
    name: text('name').notNull(),
    nameKey: text('name_key').notNull(),
    type: text('type', { enum: ['income', 'expense'] }).notNull(),
    systemKey: text('system_key', { enum: ['other', 'admin_fee'] }),
  },
  (table) => [uniqueIndex('categories_type_name_key_unique').on(table.type, table.nameKey)],
)

/** Satu catatan uang. Nominal dalam rupiah bulat, waktu dalam epoch milidetik. */
export const transactions = sqliteTable(
  'transactions',
  {
    id: integer('id').primaryKey(),
    type: text('type', { enum: ['expense', 'income', 'transfer'] }).notNull(),
    amount: integer('amount').notNull(),
    fee: integer('fee').notNull().default(0),
    occurredAt: integer('occurred_at').notNull(),
    // Kosong hanya untuk pindah uang.
    categoryId: integer('category_id').references(() => categories.id),
    store: text('store'),
    note: text('note'),
    source: text('source', { enum: ['manual', 'scan', 'notification'] }).notNull(),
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
