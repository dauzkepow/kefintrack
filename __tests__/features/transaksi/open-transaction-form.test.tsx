/** Test ketuk ganda "Tambah" atau "Ketik" dengan navigator asli. */
import { act } from '@testing-library/react-native'
import { router, Stack } from 'expo-router'
import { renderRouter, screen } from 'expo-router/testing-library'
import { Text } from 'react-native'

import { openTransactionForm } from '@/features/transaksi/open-transaction'

const routes = {
  _layout: () => <Stack />,
  index: () => <Text>Beranda</Text>,
  'transaksi-form': () => <Text>Form</Text>,
}

it('hanya membuka satu form walau diketuk dua kali', async () => {
  await renderRouter(routes)

  await act(async () => {
    openTransactionForm()
    openTransactionForm()
  })
  expect(screen.getByText('Form')).toBeOnTheScreen()

  // Satu kali kembali harus sudah sampai di layar asal.
  await act(async () => router.back())
  expect(screen.getByText('Beranda')).toBeOnTheScreen()
  expect(router.canGoBack()).toBe(false)
})
