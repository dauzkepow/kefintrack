/** Test gerbang database: memuat, siap, gagal, dan coba lagi. */
import { fireEvent, render, screen } from '@testing-library/react-native'
import { Text } from 'react-native'

import { prepareDatabase } from '@/db/client'
import { DatabaseGate } from '@/features/database/database-gate'

jest.mock('@/db/client', () => ({ prepareDatabase: jest.fn() }))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))

const mockPrepare = jest.mocked(prepareDatabase)

/** Memasang gerbang dengan isi tiruan. */
const renderGate = () =>
  render(
    <DatabaseGate>
      <Text>Isi aplikasi</Text>
    </DatabaseGate>,
  )

afterEach(() => {
  jest.restoreAllMocks()
  mockPrepare.mockReset()
})

it('menahan isi aplikasi selama database disiapkan', async () => {
  mockPrepare.mockReturnValue(new Promise(() => {}))

  await renderGate()

  expect(screen.queryByText('Isi aplikasi')).toBeNull()
  expect(screen.queryByText('Data tidak bisa dibaca')).toBeNull()
})

it('menampilkan isi aplikasi setelah database siap', async () => {
  mockPrepare.mockResolvedValue()

  await renderGate()

  expect(await screen.findByText('Isi aplikasi')).toBeTruthy()
})

it('menampilkan layar gagal, mencatat kodenya saja, lalu bisa dicoba lagi', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  mockPrepare.mockRejectedValueOnce(new Error('rincian rahasia')).mockResolvedValue()

  await renderGate()

  expect(await screen.findByText('Data tidak bisa dibaca')).toBeTruthy()
  expect(screen.queryByText('Isi aplikasi')).toBeNull()
  expect(warn).toHaveBeenCalledWith('DB_WRITE_FAILED')

  await fireEvent.press(screen.getByRole('button', { name: 'Coba lagi' }))

  expect(await screen.findByText('Isi aplikasi')).toBeTruthy()
  expect(mockPrepare).toHaveBeenCalledTimes(2)
})
