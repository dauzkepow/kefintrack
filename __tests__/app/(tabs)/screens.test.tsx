/** Test layar menu: tiap layar menampilkan judulnya. */
import { render, screen } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import HomeScreen from '@/app/(tabs)/index'
import SettingsScreen from '@/app/(tabs)/pengaturan'
import AskScreen from '@/app/(tabs)/tanya'
import TransactionsScreen from '@/app/(tabs)/transaksi'

// Isi daftar transaksi dan ringkasan Beranda dites terpisah; di sini database tidak dibuka.
jest.mock('@/features/beranda/period-summary', () => ({ PeriodSummary: () => null }))
jest.mock('@/features/transaksi/transaction-list', () => ({ TransactionList: () => null }))

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 800 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

it.each([
  ['Beranda', HomeScreen],
  ['Transaksi', TransactionsScreen],
  ['Tanya', AskScreen],
  ['Pengaturan', SettingsScreen],
])('menampilkan judul %s', async (title, MenuScreen) => {
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <MenuScreen />
    </SafeAreaProvider>,
  )

  expect(screen.getByRole('header', { name: title })).toBeOnTheScreen()
})
