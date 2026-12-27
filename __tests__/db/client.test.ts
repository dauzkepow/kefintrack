/** Test penyiapan database: urutan langkah dan penanganan migrasi yang gagal. */
import { prepareDatabase } from '@/db/client'

const mockSteps: string[] = []
const mockMigrate = jest.fn(async () => {
  mockSteps.push('migrate')
})

jest.mock('expo-sqlite', () => ({
  openDatabaseSync: () => ({ execSync: (sql: string) => mockSteps.push(sql) }),
}))
jest.mock('drizzle-orm/expo-sqlite', () => ({ drizzle: () => ({}) }))
jest.mock('drizzle-orm/expo-sqlite/migrator', () => ({ migrate: () => mockMigrate() }))
jest.mock('@/db/seed', () => ({ seedDefaultCategories: () => mockSteps.push('seed') }))
jest.mock('@drizzle/migrations', () => ({}))

beforeEach(() => {
  mockSteps.length = 0
})

it('memigrasi tanpa foreign key, menyalakannya, lalu mengisi kategori', async () => {
  await prepareDatabase()

  expect(mockSteps).toEqual([
    'PRAGMA foreign_keys = OFF',
    'migrate',
    'PRAGMA foreign_keys = ON',
    'seed',
  ])
})

it('tidak mengisi kategori bila migrasi gagal', async () => {
  mockMigrate.mockRejectedValueOnce(new Error('migrasi rusak'))

  await expect(prepareDatabase()).rejects.toThrow('migrasi rusak')

  expect(mockSteps).not.toContain('seed')
})
