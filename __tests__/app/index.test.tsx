/** Test layar awal: memastikan kerangka, alias `@/`, dan Jest bekerja. */
import { render, screen } from '@testing-library/react-native'

import HomeScreen from '@/app/index'

describe('HomeScreen', () => {
  it('menampilkan nama aplikasi sebagai judul', async () => {
    await render(<HomeScreen />)

    expect(screen.getByRole('header', { name: 'Kefintrack' })).toBeOnTheScreen()
  })
})
