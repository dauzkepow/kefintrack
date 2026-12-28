/** Test penyiapan database: urutan langkah dan penanganan migrasi yang gagal. */
const mockSteps: string[] = []
const mockMigrate = jest.fn(async () => {
  mockSteps.push('migrate')
})

const mockOpen = jest.fn(() => ({ execSync: (sql: string) => mockSteps.push(sql) }))

jest.mock('expo-sqlite', () => ({ openDatabaseSync: () => mockOpen() }))
jest.mock('drizzle-orm/expo-sqlite', () => ({ drizzle: () => ({}) }))
jest.mock('drizzle-orm/expo-sqlite/migrator', () => ({ migrate: () => mockMigrate() }))
jest.mock('@/db/seed', () => ({ seedDefaultCategories: () => mockSteps.push('seed') }))
jest.mock('@drizzle/migrations', () => ({}))

/**
 * Memuat `client.ts` baru, supaya koneksi dari test sebelumnya tidak terbawa.
 *
 * @returns isi modul klien.
 */
const loadClient = () => jest.requireActual<typeof import('@/db/client')>('@/db/client')

beforeEach(() => {
  jest.resetModules()
  mockOpen.mockClear()
  mockSteps.length = 0
})

it('memigrasi tanpa foreign key, menyalakannya, lalu mengisi kategori', async () => {
  await loadClient().prepareDatabase()

  expect(mockSteps).toEqual([
    'PRAGMA foreign_keys = OFF',
    'migrate',
    'PRAGMA foreign_keys = ON',
    'seed',
  ])
})

it('tidak mengisi kategori bila migrasi gagal', async () => {
  mockMigrate.mockRejectedValueOnce(new Error('migrasi rusak'))

  await expect(loadClient().prepareDatabase()).rejects.toThrow('migrasi rusak')

  expect(mockSteps).not.toContain('seed')
})

it('tidak membuka database saat modul hanya diimpor', () => {
  loadClient()

  expect(mockOpen).not.toHaveBeenCalled()
})

it('gagal buka menjadi promise yang ditolak, lalu dibuka lagi saat dicoba ulang', async () => {
  mockOpen.mockImplementationOnce(() => {
    throw new Error('penyimpanan bermasalah')
  })
  const { prepareDatabase } = loadClient()

  await expect(prepareDatabase()).rejects.toThrow('penyimpanan bermasalah')
  expect(mockSteps).toEqual([])

  await prepareDatabase()

  expect(mockSteps).toContain('seed')
})

it('memakai satu koneksi untuk penyiapan dan service', async () => {
  const { prepareDatabase, getDatabase } = loadClient()

  await prepareDatabase()

  expect(getDatabase()).toBe(getDatabase())
  expect(mockOpen).toHaveBeenCalledTimes(1)
})
