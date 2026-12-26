/** Test pilihan tombol +: urutan "Scan nota" di atas "Ketik". */
import { render, screen } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { AddOptionsSheet } from '@/features/tambah/add-options-sheet'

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
