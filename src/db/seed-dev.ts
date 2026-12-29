/**
 * Data uji untuk mengukur performa (task 16). Hanya bisa jalan di varian dev: fungsi penulis
 * menolak bekerja di tempat lain, agar data keuangan asli tidak pernah tercampur data palsu.
 */
import { and, count, eq } from 'drizzle-orm'
import { defaultDatabaseDirectory } from 'expo-sqlite'

import { categories, settings, transactions } from '@/db/schema'
import type { AppDatabase } from '@/db/types'
import { toNameKey } from '@/lib/category-name'
import { AppError } from '@/lib/errors'

/** Jumlah transaksi sekali tambah (PRD bagian performa). */
export const SEED_COUNT = 10_000
/** Kategori pengeluaran buatan data uji; menampung separuh pengeluaran untuk uji hapus (task 64). */
export const SEED_CATEGORY_NAME = 'Data uji'
/**
 * Penanda baris data uji di `created_at`. Transaksi asli selalu berisi waktu sekarang dan tidak
 * bisa diisi pengguna, jadi penghapusan berdasarkan nilai ini tidak mungkin mengenai data asli.
 */
export const SEED_CREATED_AT = -1

const DEV_APPLICATION_ID = 'id.kefintrack.app.dev'
const SEED_CATEGORY_SETTING = 'dev_seed_category_id'
const SEED_STORE = 'Data uji'
const SEED_SPREAD_MS = 365 * 24 * 60 * 60 * 1000
// Dipecah agar satu perintah SQL tidak melewati batas jumlah parameter SQLite.
const ROWS_PER_INSERT = 500
// Campuran buatan: tiap ke-10 pemasukan, tiap ke-25 pindah uang berbiaya, sisanya pengeluaran.
const INCOME_EVERY = 10
const TRANSFER_EVERY = 25
const TRANSFER_FEE = 2_500
const AMOUNT_STEP = 500
const AMOUNT_VARIATIONS = 200

/** Id kategori yang dipakai baris data uji. */
type SeedCategories = { seed: number; expense: number[]; income: number[] }

/**
 * Menentukan apakah aplikasi ini varian uji. Diperiksa dari folder database HP, yang memuat id
 * aplikasi terpasang, karena build debug pun bisa memakai identitas aplikasi harian (QA task 1).
 *
 * @returns `true` hanya pada build debug beridentitas `.dev`; selain itu, atau bila tidak
 *   diketahui, `false`. Tanpa efek samping.
 */
export function isDevVariant(): boolean {
  return __DEV__ && Boolean(defaultDatabaseDirectory?.includes(`/${DEV_APPLICATION_ID}/`))
}

/**
 * Menghentikan penulisan data uji di luar varian dev.
 *
 * @returns tanpa nilai.
 * @throws `AppError('UNKNOWN')` bila bukan varian dev.
 */
function assertDevVariant(): void {
  if (!isDevVariant()) throw new AppError('UNKNOWN')
}

/**
 * Mengambil kategori "Data uji", dan membuatnya bila belum ada. Id yang dibuat di sini dicatat,
 * supaya kategori bernama sama buatan pengguna tidak ikut terhapus.
 *
 * @param db database atau transaksi database.
 * @returns id kategori; efek samping: bisa menambah satu kategori dan satu pengaturan.
 */
function ensureSeedCategory(db: AppDatabase): number {
  const nameKey = toNameKey(SEED_CATEGORY_NAME)
  const existing = db
    .select({ id: categories.id, type: categories.type })
    .from(categories)
    .where(eq(categories.nameKey, nameKey))
    .all()
    .find((category) => category.type === 'expense')
  if (existing) return existing.id

  const { id } = db
    .insert(categories)
    .values({ name: SEED_CATEGORY_NAME, nameKey, type: 'expense' })
    .returning({ id: categories.id })
    .get()
  const value = String(id)
  db.insert(settings)
    .values({ key: SEED_CATEGORY_SETTING, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } })
    .run()
  return id
}

/**
 * Mengumpulkan kategori tujuan baris data uji.
 *
 * @param db database atau transaksi database.
 * @returns id kategori data uji dan kategori lain per jenis; efek samping: lihat
 *   `ensureSeedCategory`.
 */
function collectSeedCategories(db: AppDatabase): SeedCategories {
  const seed = ensureSeedCategory(db)
  const rows = db.select({ id: categories.id, type: categories.type }).from(categories).all()
  const idsOf = (type: 'expense' | 'income') =>
    rows.filter((row) => row.type === type && row.id !== seed).map((row) => row.id)
  return { seed, expense: idsOf('expense'), income: idsOf('income') }
}

/**
 * Menyusun satu baris data uji. Isinya ditentukan nomor urut, jadi hasil ukur bisa diulang.
 *
 * @param index nomor baris mulai 0.
 * @param now waktu terbaru yang boleh dipakai, epoch ms.
 * @param ids kategori tujuan.
 * @returns isi kolom satu transaksi.
 */
function buildSeedRow(index: number, now: number, ids: SeedCategories) {
  const isTransfer = index % TRANSFER_EVERY === TRANSFER_EVERY - 1
  const isIncome = !isTransfer && index % INCOME_EVERY === 0
  const pool = isIncome ? ids.income : ids.expense
  // Baris ganjil masuk "Data uji" agar satu kategori dipakai ribuan transaksi.
  const expenseCategory = index % 2 === 1 ? ids.seed : pool[(index / 2) % pool.length]
  const categoryId = isIncome ? pool[index % pool.length] : expenseCategory

  return {
    type: isTransfer
      ? ('transfer' as const)
      : isIncome
        ? ('income' as const)
        : ('expense' as const),
    amount: ((index % AMOUNT_VARIATIONS) + 1) * AMOUNT_STEP,
    fee: isTransfer ? TRANSFER_FEE : 0,
    // Disebar rata sepanjang satu tahun ke belakang, tidak pernah di masa depan.
    occurredAt: now - Math.floor((index * SEED_SPREAD_MS) / SEED_COUNT),
    categoryId: isTransfer ? null : categoryId,
    store: SEED_STORE,
    source: 'manual' as const,
    createdAt: SEED_CREATED_AT,
  }
}

/**
 * Menambahkan data uji ke data yang sudah ada, dalam satu transaksi database.
 *
 * @param db database aplikasi.
 * @returns jumlah baris yang ditambahkan; efek samping: menambah `SEED_COUNT` transaksi dan,
 *   bila belum ada, kategori "Data uji".
 * @throws `AppError('UNKNOWN')` di luar varian dev, atau error SQLite (semua dibatalkan).
 */
export function insertSeedData(db: AppDatabase): number {
  assertDevVariant()
  const now = Date.now()
  db.transaction((tx) => {
    const ids = collectSeedCategories(tx)
    for (let start = 0; start < SEED_COUNT; start += ROWS_PER_INSERT) {
      const size = Math.min(ROWS_PER_INSERT, SEED_COUNT - start)
      const rows = Array.from({ length: size }, (_, offset) =>
        buildSeedRow(start + offset, now, ids),
      )
      tx.insert(transactions).values(rows).run()
    }
  })
  return SEED_COUNT
}

/**
 * Menghapus kategori "Data uji" buatan `insertSeedData` bila sudah tidak dipakai transaksi.
 * Kategori yang sudah diganti nama dianggap milik pengguna dan dibiarkan.
 *
 * @param db database atau transaksi database.
 * @returns tanpa nilai; efek samping: bisa menghapus satu kategori dan satu pengaturan.
 */
function removeSeedCategory(db: AppDatabase): void {
  const stored = db
    .select({ value: settings.value })
    .from(settings)
    .where(eq(settings.key, SEED_CATEGORY_SETTING))
    .get()
  if (!stored) return

  const id = Number(stored.value)
  const inUse = db
    .select({ id: transactions.id })
    .from(transactions)
    .where(eq(transactions.categoryId, id))
    .limit(1)
    .get()
  // Transaksi asli yang dicatat di kategori ini tidak boleh kehilangan kategorinya.
  if (inUse) return

  const isStillSeed = and(
    eq(categories.id, id),
    eq(categories.nameKey, toNameKey(SEED_CATEGORY_NAME)),
  )
  db.delete(categories).where(isStillSeed).run()
  db.delete(settings).where(eq(settings.key, SEED_CATEGORY_SETTING)).run()
}

/**
 * Menghapus hanya baris bertanda data uji, dalam satu transaksi database.
 *
 * @param db database aplikasi.
 * @returns jumlah transaksi yang dihapus; efek samping: mengubah `transactions`, dan bisa
 *   `categories` serta `settings`.
 * @throws `AppError('UNKNOWN')` di luar varian dev, atau error SQLite (semua dibatalkan).
 */
export function deleteSeedData(db: AppDatabase): number {
  assertDevVariant()
  return db.transaction((tx) => {
    const isSeed = eq(transactions.createdAt, SEED_CREATED_AT)
    const { total } = tx.select({ total: count() }).from(transactions).where(isSeed).get()!
    tx.delete(transactions).where(isSeed).run()
    removeSeedCategory(tx)
    return total
  })
}
