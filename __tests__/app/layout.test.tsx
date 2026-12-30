/** Test layout akar: ikon status bar harus gelap agar terbaca di latar terang. */
import { render } from '@testing-library/react-native'

import RootLayout from '@/app/_layout'

const mockStatusBar = jest.fn((_props: { style: string }) => null)

jest.mock('expo-status-bar', () => ({
  StatusBar: (props: { style: string }) => mockStatusBar(props),
}))
// Jest tidak bisa membaca CSS; gaya diproses Metro, bukan test.
jest.mock('@/global.css', () => ({}))
jest.mock('expo-router', () => ({ Stack: () => null }))
// Gerbang database dites terpisah; di sini database asli tidak dibuka.
jest.mock('@/features/database/database-gate', () => ({ DatabaseGate: () => null }))
jest.mock('@/features/kunci/lock-gate', () => ({ LockGate: () => null }))

it('memasang status bar berikon gelap', async () => {
  await render(<RootLayout />)

  expect(mockStatusBar).toHaveBeenCalledWith(expect.objectContaining({ style: 'dark' }))
})
