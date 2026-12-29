/** Test service pengaturan di atas SQLite memori. */
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'

import { settings } from '@/db/schema'
import type { AppDatabase } from '@/db/types'
import { getNickname, setNickname } from '@/services/settings'

let sqlite: Database
let db: AppDatabase

beforeEach(() => {
  sqlite = new Database(':memory:')
  const connection = drizzle(sqlite)
  migrate(connection, { migrationsFolder: 'drizzle' })
  db = connection
})

afterEach(() => sqlite.close())

it('memakai "Bayu" sebelum pernah diubah', async () => {
  await expect(getNickname(db)).resolves.toBe('Bayu')
})

it('menyimpan nama rapi dan menggantinya tanpa baris ganda', async () => {
  await setNickname(db, '  Dika\u200B ')
  await setNickname(db, ' Rani ')

  await expect(getNickname(db)).resolves.toBe('Rani')
  expect(db.select().from(settings).all()).toEqual([{ key: 'nickname', value: 'Rani' }])
})

it.each([
  ['', 'NICKNAME_REQUIRED'],
  ['   ', 'NICKNAME_REQUIRED'],
  ['\u200B', 'NICKNAME_REQUIRED'],
  ['a'.repeat(21), 'UNKNOWN'],
])('menolak %j dan mempertahankan nama lama', async (name, code) => {
  await setNickname(db, 'Dika')

  await expect(setNickname(db, name)).rejects.toMatchObject({ code })
  await expect(getNickname(db)).resolves.toBe('Dika')
})

it('mengabaikan nilai tersimpan yang tidak sah', async () => {
  db.insert(settings).values({ key: 'nickname', value: '   ' }).run()

  await expect(getNickname(db)).resolves.toBe('Bayu')
})

it('melaporkan gagal tulis dan gagal baca', async () => {
  sqlite.exec('DROP TABLE settings')

  await expect(setNickname(db, 'Dika')).rejects.toMatchObject({ code: 'DB_WRITE_FAILED' })
  await expect(getNickname(db)).rejects.toMatchObject({ code: 'DB_READ_FAILED' })
})
