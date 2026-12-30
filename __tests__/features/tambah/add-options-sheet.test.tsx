/** Test pilihan tombol +: urutan pilihan dan "Ketik" membuka form. */
import { fireEvent, render, screen } from '@testing-library/react-native'
import { router } from 'expo-router'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { AddOptionsSheet } from '@/features/tambah/add-options-sheet'

jest.mock('expo-router', () => ({ router: { navigate: jest.fn() } }))

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 800 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

it('menaruh "Ketik" paling bawah, paling dekat jempol', async () => {
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <AddOptionsSheet isVisible onClose={jest.fn()} />
    </SafeAreaProvider>,
  )

  const buttons = screen.getAllByRole('button', { name: /Scan nota|Ketik/ })

  expect(buttons).toHaveLength(2)
  expect(buttons[0]).toHaveTextContent('Scan nota')
  expect(buttons[1]).toHaveTextContent('Ketik')
})

it('menutup sheet lalu membuka form lewat "Ketik"', async () => {
  const onClose = jest.fn()
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <AddOptionsSheet isVisible onClose={onClose} />
    </SafeAreaProvider>,
  )

  await fireEvent.press(screen.getByRole('button', { name: 'Ketik' }))

  expect(onClose).toHaveBeenCalledTimes(1)
  expect(router.navigate).toHaveBeenCalledWith('/transaksi-form')
})

it('menutup sheet lalu membuka kamera lewat "Scan nota"', async () => {
  const onClose = jest.fn()
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <AddOptionsSheet isVisible onClose={onClose} />
    </SafeAreaProvider>,
  )

  await fireEvent.press(screen.getByRole('button', { name: 'Scan nota' }))

  expect(onClose).toHaveBeenCalledTimes(1)
  expect(router.navigate).toHaveBeenCalledWith('/kamera')
})
