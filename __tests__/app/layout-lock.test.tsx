/** Test S-04: seluruh navigator berada di dalam gerbang kunci, jadi tautan tidak melewatinya. */
import { render, screen } from '@testing-library/react-native'

import RootLayout from '@/app/_layout'

jest.mock('expo-status-bar', () => ({ StatusBar: () => null }))
jest.mock('@/global.css', () => ({}))
jest.mock('expo-router', () => {
  const { Text: MockText } = jest.requireActual('react-native')
  return { Stack: () => <MockText>Navigator</MockText> }
})
jest.mock('@/features/database/database-gate', () => ({
  DatabaseGate: ({ children }: { children: unknown }) => children,
}))
// Gerbang terkunci: isinya tidak dirender.
jest.mock('@/features/kunci/lock-gate', () => ({ LockGate: () => null }))

it('tidak merender navigator di luar gerbang kunci', async () => {
  await render(<RootLayout />)

  expect(screen.queryByText('Navigator')).toBeNull()
})
