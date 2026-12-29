/** Test menu bawah: urutan, menu aktif, pindah rute, tombol +, dan keyboard terbuka. */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { Keyboard } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { MainTabBar, type MainTabBarProps } from '@/features/navigation/main-tab-bar'

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 800 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}
const ROUTE_NAMES = ['index', 'transaksi', 'tanya', 'pengaturan']

/**
 * Merender menu bawah dengan navigator tiruan yang sedang di Beranda.
 *
 * @param isPrevented apakah event `tabPress` dibatalkan pendengar lain.
 * @returns tiruan `navigate` untuk diperiksa.
 */
async function renderTabBar({ isPrevented = false } = {}) {
  const navigate = jest.fn()
  const props = {
    state: { index: 0, routes: ROUTE_NAMES.map((name) => ({ name, key: `${name}-key` })) },
    navigation: { navigate, emit: () => ({ defaultPrevented: isPrevented }) },
  } as unknown as MainTabBarProps

  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <MainTabBar {...props} />
    </SafeAreaProvider>,
  )
  return navigate
}

describe('MainTabBar', () => {
  it('menampilkan empat menu berurutan dan menandai yang aktif', async () => {
    await renderTabBar()

    const tabs = screen.getAllByRole('tab')

    expect(tabs.map((tab) => tab.props.accessibilityLabel)).toEqual([
      'Beranda',
      'Transaksi',
      'Tanya',
      'Pengaturan',
    ])
    expect(screen.getByRole('tab', { name: 'Beranda' })).toBeSelected()
    expect(screen.getByRole('tab', { name: 'Tanya' })).not.toBeSelected()
  })

  it('berpindah ke menu yang diketuk, tetapi tidak untuk menu aktif', async () => {
    const navigate = await renderTabBar()

    await fireEvent.press(screen.getByRole('tab', { name: 'Beranda' }))
    expect(navigate).not.toHaveBeenCalled()

    await fireEvent.press(screen.getByRole('tab', { name: 'Transaksi' }))
    expect(navigate).toHaveBeenCalledWith('transaksi')
  })

  it('tidak berpindah bila event tabPress dibatalkan', async () => {
    const navigate = await renderTabBar({ isPrevented: true })

    await fireEvent.press(screen.getByRole('tab', { name: 'Tanya' }))

    expect(navigate).not.toHaveBeenCalled()
  })

  it('melebarkan menu mengikuti panjang label agar "Pengaturan" tidak mengecil', async () => {
    await renderTabBar()

    for (const tab of screen.getAllByRole('tab')) {
      expect(tab.props.className).toContain('flex-auto')
    }
  })

  it('membuka sheet lewat tombol +', async () => {
    await renderTabBar()
    expect(screen.queryByText('Ketik')).toBeNull()

    await fireEvent.press(screen.getByRole('button', { name: 'Tambah' }))

    expect(screen.getByText('Ketik')).toBeOnTheScreen()
    expect(screen.getByText('Scan nota')).toBeOnTheScreen()
  })

  // Selidikan "kembali sesaat setelah +": di sisi JS, Modal harus ada begitu ketukan selesai.
  it('sheet bisa ditutup dengan tombol kembali segera setelah + diketuk', async () => {
    await renderTabBar()

    await fireEvent.press(screen.getByRole('button', { name: 'Tambah' }))
    const [modal] = screen.container.queryAll((node) => node.type === 'Modal')
    await fireEvent(modal, 'requestClose')

    await waitFor(() => expect(screen.queryByText('Ketik')).toBeNull())
  })

  it('menyembunyikan menu selama keyboard terbuka', async () => {
    const listeners: Record<string, () => void> = {}
    jest.spyOn(Keyboard, 'addListener').mockImplementation((event, listener) => {
      listeners[event] = listener as () => void
      return { remove: jest.fn() } as unknown as ReturnType<typeof Keyboard.addListener>
    })
    await renderTabBar()

    await act(async () => listeners.keyboardDidShow())
    expect(screen.queryAllByRole('tab')).toHaveLength(0)

    await act(async () => listeners.keyboardDidHide())
    expect(screen.getAllByRole('tab')).toHaveLength(4)
  })
})
