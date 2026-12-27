/** Tipe database bersama untuk service, seed, dan test. */
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core'

/**
 * Database Drizzle sinkron: expo-sqlite di HP, better-sqlite3 di test.
 * Parameter pertama setiap fungsi service memakai tipe ini.
 */
export type AppDatabase = BaseSQLiteDatabase<'sync', unknown>
