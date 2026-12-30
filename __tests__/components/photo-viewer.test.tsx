/** Test penampil foto layar penuh saat aplikasi terkunci (QA T26-3). */
import { fireEvent, render, screen } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { CoveredContext } from '@/components/covered-context'
import { PhotoThumbnail } from '@/components/photo-thumbnail'

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 800 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

/** Foto kecil dengan status tertutup kunci yang bisa diatur. */
const thumbnail = (isCovered: boolean) => (
  <SafeAreaProvider initialMetrics={METRICS}>
    <CoveredContext.Provider value={isCovered}>
      <PhotoThumbnail uri="file:///receipts/nota.jpg" />
    </CoveredContext.Provider>
  </SafeAreaProvider>
)

// Modal tampil di atas Modal kunci, jadi foto harus hilang selama terkunci.
it('menyembunyikan foto layar penuh saat terkunci dan menampilkannya lagi setelah dibuka', async () => {
  const view = await render(thumbnail(false))
  await fireEvent.press(screen.getByRole('imagebutton', { name: 'Foto nota' }))
  expect(screen.getByTestId('zoom-area')).toBeVisible()

  await view.rerender(thumbnail(true))
  expect(screen.queryByTestId('zoom-area')).toBeNull()

  await view.rerender(thumbnail(false))
  expect(screen.getByTestId('zoom-area')).toBeVisible()
})
