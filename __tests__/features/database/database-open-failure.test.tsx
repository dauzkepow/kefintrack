/** Test gerbang dengan `client.ts` asli saat file database tidak bisa dibuka. */
import { fireEvent, render, screen } from '@testing-library/react-native'
import { Text } from 'react-native'

import { DatabaseGate } from '@/features/database/database-gate'

jest.mock('expo-sqlite', () => ({
  openDatabaseSync: jest
    .fn(() => ({ execSync: () => {} }))
    .mockImplementationOnce(() => {
      throw new Error('penyimpanan bermasalah')
    }),
}))
jest.mock('drizzle-orm/expo-sqlite', () => ({ drizzle: () => ({}) }))
jest.mock('drizzle-orm/expo-sqlite/migrator', () => ({ migrate: async () => {} }))
jest.mock('@/db/seed', () => ({ seedDefaultCategories: () => {} }))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))

it('menampilkan "Coba lagi" saat gagal buka, lalu masuk setelah berhasil', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})

  await render(
    <DatabaseGate>
      <Text>Isi aplikasi</Text>
    </DatabaseGate>,
  )

  expect(await screen.findByText('Data tidak bisa dibaca')).toBeTruthy()

  await fireEvent.press(screen.getByRole('button', { name: 'Coba lagi' }))

  expect(await screen.findByText('Isi aplikasi')).toBeTruthy()
  warn.mockRestore()
})
