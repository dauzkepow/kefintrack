/**
 * Test hapus semua data (F-03.7), termasuk gagal di tengah jalan: aplikasi tidak boleh
 * berakhir tanpa kunci selama data masih ada.
 */
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'

import { categories, settings, transactions } from '@/db/schema'
import { seedDefaultCategories } from '@/db/seed'
import type { AppDatabase } from '@/db/types'
import { eraseAllData, getStartupState, saveNewPin, verifyPin } from '@/services/auth'
import { getApiKey, setApiKey } from '@/services/settings'

const mockStore = new Map<string, string>()
const mockDeleteItem = jest.fn()
const mockDeleteAllPhotos = jest.fn()

jest.mock('@/services/photos', () => ({ deleteAllPhotos: () => mockDeleteAllPhotos() }))

jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockStore.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => {
    mockStore.set(key, value)
  },
  deleteItemAsync: (key: string) => mockDeleteItem(key),
}))
jest.mock('expo-crypto', () => {
  const nodeCrypto = jest.requireActual('node:crypto')
  return {
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    digestStringAsync: async (_algorithm: string, data: string) =>
      nodeCrypto.createHash('sha256').update(data).digest('hex'),
    getRandomBytesAsync: async (count: number) => new Uint8Array(nodeCrypto.randomBytes(count)),
  }
})

const PIN = '482915'

let sqlite: Database
let db: AppDatabase

const countTransactions = () => db.select().from(transactions).all().length
const categoryNames = () =>
  db
    .select()
    .from(categories)
    .all()
    .map((category) => category.name)

beforeEach(async () => {
  sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  const connection = drizzle(sqlite)
  migrate(connection, { migrationsFolder: 'drizzle' })
  db = connection
  mockStore.clear()
  mockDeleteAllPhotos.mockReset()
  mockDeleteItem.mockReset().mockImplementation(async (key: string) => {
    mockStore.delete(key)
  })

  seedDefaultCategories(db)
  db.insert(categories).values({ name: 'Kucing', nameKey: 'kucing', type: 'expense' }).run()
  const category = db.select().from(categories).all().at(-1)
  db.insert(transactions)
    .values({
      type: 'expense',
      amount: 5000,
      occurredAt: 1,
      categoryId: category?.id,
      source: 'manual',
      createdAt: 1,
    })
    .run()
  db.insert(settings).values({ key: 'nickname', value: 'Rahasia' }).run()
  await saveNewPin(db, PIN)
  mockStore.set('biometric_enabled', '1')
})

afterEach(() => {
  sqlite.close()
})

it('menghapus semuanya sehingga aplikasi seperti baru', async () => {
  await eraseAllData(db)

  expect(countTransactions()).toBe(0)
  expect(db.select().from(settings).all()).toEqual([])
  expect(categoryNames()).toContain('Lainnya')
  expect(categoryNames()).not.toContain('Kucing')
  expect(mockStore.size).toBe(0)
  expect(mockDeleteAllPhotos).toHaveBeenCalledTimes(1)
  await expect(getStartupState(db)).resolves.toBe('create')
})

it('tetap terkunci dengan PIN lama bila foto gagal dihapus', async () => {
  mockDeleteAllPhotos.mockImplementation(() => {
    throw new Error('gagal')
  })

  await expect(eraseAllData(db)).rejects.toMatchObject({ code: 'ERASE_INCOMPLETE' })

  expect(mockDeleteItem).not.toHaveBeenCalled()
  await expect(getStartupState(db)).resolves.toBe('locked')
})

it('menghapus API key Gemini yang disimpan dari Pengaturan', async () => {
  await setApiKey('kunci-uji')

  await eraseAllData(db)

  await expect(getApiKey()).resolves.toBeNull()
})

it('menghapus PIN paling akhir', async () => {
  await eraseAllData(db)

  expect(mockDeleteItem.mock.calls.at(-1)).toEqual(['pin_hash'])
})

it('tidak menghapus apa pun bila database gagal di tengah', async () => {
  const before = categoryNames()
  // Gagal setelah transaksi dan kategori sudah dihapus di dalam transaksi database.
  sqlite.exec(
    "CREATE TRIGGER block_erase BEFORE DELETE ON settings BEGIN SELECT RAISE(ABORT, 'x'); END",
  )

  await expect(eraseAllData(db)).rejects.toMatchObject({ code: 'DB_WRITE_FAILED' })

  expect(countTransactions()).toBe(1)
  expect(categoryNames()).toEqual(before)
  expect(mockDeleteAllPhotos).not.toHaveBeenCalled()
  expect(mockDeleteItem).not.toHaveBeenCalled()
  await expect(getStartupState(db)).resolves.toBe('locked')
  await expect(verifyPin(PIN)).resolves.toEqual({ ok: true })
})

it.each(['gemini_api_key', 'biometric_enabled', 'pin_failed_count', 'pin_hash'])(
  'tetap terkunci dengan PIN lama bila hapus %s gagal, dan bisa diulang',
  async (failingKey) => {
    mockDeleteItem.mockImplementation(async (key: string) => {
      if (key === failingKey) throw new Error('keystore')
      mockStore.delete(key)
    })

    await expect(eraseAllData(db)).rejects.toMatchObject({ code: 'ERASE_INCOMPLETE' })

    expect(countTransactions()).toBe(0)
    await expect(getStartupState(db)).resolves.toBe('locked')
    await expect(verifyPin(PIN)).resolves.toEqual({ ok: true })

    mockDeleteItem.mockImplementation(async (key: string) => {
      mockStore.delete(key)
    })
    await eraseAllData(db)
    await expect(getStartupState(db)).resolves.toBe('create')
  },
)
