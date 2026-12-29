/** Test tombol data uji: tersembunyi di luar dev, dan menulis hanya sesudah konfirmasi. */
import { act, fireEvent, render, screen } from '@testing-library/react-native'

import { DevDataSection } from '@/features/dev/dev-data-section'
import { addDevData, isDevVariant, removeDevData } from '@/services/dev-data'

jest.mock('@/db/client', () => ({ getDatabase: () => ({}) }))
jest.mock('expo-sqlite', () => ({}))
jest.mock('@/services/dev-data', () => ({
  isDevVariant: jest.fn(),
  addDevData: jest.fn(async () => 10_000),
  removeDevData: jest.fn(async () => 10_000),
}))

beforeEach(() => {
  jest.useFakeTimers()
  jest.clearAllMocks()
  jest.mocked(isDevVariant).mockReturnValue(true)
})

afterEach(() => jest.useRealTimers())

/** Mengetuk tombol bernama `name`; konfirmasi memakai nama yang sama, jadi ambil yang terakhir. */
const press = (name: string) => fireEvent.press(screen.getAllByRole('button', { name }).at(-1)!)
/** Membiarkan jeda sebelum penulisan lewat. */
const finish = () => act(async () => void (await jest.advanceTimersByTimeAsync(200)))

it('tidak menampilkan apa pun di luar varian dev', async () => {
  jest.mocked(isDevVariant).mockReturnValue(false)

  await render(<DevDataSection />)

  expect(screen.toJSON()).toBeNull()
})

it('tambah meminta konfirmasi yang menyebut data ditambahkan; Batal tidak menulis', async () => {
  await render(<DevDataSection />)

  await press('Tambah 10.000 data uji')
  expect(screen.getByText(/ditambahkan ke data yang sudah ada/)).toBeOnTheScreen()
  await press('Batal')
  await finish()

  expect(addDevData).not.toHaveBeenCalled()
})

it('menambah dan menghapus sesudah konfirmasi, lalu menampilkan hasilnya', async () => {
  await render(<DevDataSection />)

  await press('Tambah 10.000 data uji')
  await press('Tambah 10.000 data uji')
  await finish()
  expect(addDevData).toHaveBeenCalledTimes(1)
  expect(screen.getByText(/10000 data uji ditambahkan dalam/)).toBeOnTheScreen()

  await press('Hapus data uji')
  await press('Hapus data uji')
  await finish()
  expect(removeDevData).toHaveBeenCalledTimes(1)
  expect(screen.getByText(/10000 data uji dihapus dalam/)).toBeOnTheScreen()
})

it('gagal menampilkan pesan dan hanya mencatat kode', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  jest.mocked(addDevData).mockRejectedValueOnce(new Error('rahasia 25000'))
  await render(<DevDataSection />)

  await press('Tambah 10.000 data uji')
  await press('Tambah 10.000 data uji')
  await finish()

  expect(screen.getByText('Gagal. Coba lagi.')).toBeOnTheScreen()
  expect(warn.mock.calls).toEqual([['UNKNOWN']])
  warn.mockRestore()
})
