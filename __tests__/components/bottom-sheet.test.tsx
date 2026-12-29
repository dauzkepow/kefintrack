/** Test sheet bawah: terbuka, tertutup, cara menutup, dan "Kurangi animasi". */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { AccessibilityInfo, Animated, PanResponder, Text } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { BottomSheet } from '@/components/bottom-sheet'
import { SHEET_DURATION } from '@/constants/layout'

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 800 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

// Render pertama tanpa cache transformasi bisa melewati batas bawaan 5 detik.
jest.setTimeout(15000)

/**
 * Menyusun sheet uji di dalam penyedia area aman.
 *
 * @param isVisible terbuka atau tidak.
 * @param onClose tiruan penutup.
 * @returns elemen untuk dirender.
 */
const buildSheet = (isVisible: boolean, onClose: () => void) => (
  <SafeAreaProvider initialMetrics={METRICS}>
    <BottomSheet isVisible={isVisible} onClose={onClose} closeLabel="Tutup">
      <Text>Isi sheet</Text>
    </BottomSheet>
  </SafeAreaProvider>
)

/** Mengambil konfigurasi PanResponder yang terakhir dibuat sheet. */
const getSwipeConfig = (createSpy: jest.SpyInstance) => createSpy.mock.calls.at(-1)?.[0]

/**
 * Melepas usapan lewat konfigurasi PanResponder yang terakhir dibuat sheet.
 * Callback dipanggil langsung karena test tidak bisa membuat riwayat sentuhan asli.
 *
 * @param createSpy pengintai `PanResponder.create`.
 * @param gesture jarak (`dy`) dan kecepatan (`vy`) usapan; positif berarti ke bawah.
 */
async function releaseSwipe(
  createSpy: jest.SpyInstance,
  gesture: { dy: number; vy: number },
): Promise<void> {
  const config = getSwipeConfig(createSpy)
  await act(async () => config.onPanResponderRelease({}, { dx: 0, ...gesture }))
}

describe('BottomSheet', () => {
  afterEach(() => jest.restoreAllMocks())

  it.each([
    ['jauh', { dy: 120, vy: 0 }],
    ['pendek tetapi cepat', { dy: 20, vy: 1 }],
  ])('menutup saat diusap ke bawah %s', async (_label, gesture) => {
    const createSpy = jest.spyOn(PanResponder, 'create')
    const onClose = jest.fn()
    await render(buildSheet(true, onClose))

    await releaseSwipe(createSpy, gesture)

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['diusap pendek ke bawah', { dy: 20, vy: 0.1 }],
    ['diusap ke atas', { dy: -120, vy: -1 }],
  ])('tetap terbuka saat %s', async (_label, gesture) => {
    const createSpy = jest.spyOn(PanResponder, 'create')
    const onClose = jest.fn()
    await render(buildSheet(true, onClose))

    await releaseSwipe(createSpy, gesture)

    expect(onClose).not.toHaveBeenCalled()
  })

  it.each([
    ['ke bawah', { dx: 0, dy: 20 }, true],
    ['ke bawah agak miring', { dx: -10, dy: 20 }, true],
    ['yang terlalu pendek', { dx: 0, dy: 8 }, false],
    ['yang lebih mendatar', { dx: 30, dy: 20 }, false],
    ['ke atas', { dx: 0, dy: -20 }, false],
  ])('mengambil alih usapan %s dengan benar', async (_label, gesture, isTaken) => {
    const createSpy = jest.spyOn(PanResponder, 'create')
    await render(buildSheet(true, jest.fn()))
    const config = getSwipeConfig(createSpy)

    expect(config.onMoveShouldSetPanResponderCapture({}, gesture)).toBe(isTaken)
  })

  it.each([
    ['ke bawah', 30, 30],
    ['ke atas', -30, 0],
  ])(
    'saat jari bergerak %s, geser sheet tidak naik di atas posisi buka',
    async (_l, dy, offset) => {
      const createSpy = jest.spyOn(PanResponder, 'create')
      const setValueSpy = jest.spyOn(Animated.Value.prototype, 'setValue')
      await render(buildSheet(true, jest.fn()))
      const config = getSwipeConfig(createSpy)
      setValueSpy.mockClear()

      await act(async () => config.onPanResponderMove({}, { dx: 0, dy }))

      expect(setValueSpy).toHaveBeenCalledWith(offset)
    },
  )

  it('menutup lewat tombol kembali Android', async () => {
    const onClose = jest.fn()
    await render(buildSheet(true, onClose))

    const [modal] = screen.container.queryAll((node) => node.type === 'Modal')
    await fireEvent(modal, 'requestClose')

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['memakai', false, SHEET_DURATION],
    ['mematikan', true, { open: 0, close: 0 }],
  ])('%s gerak sesuai "Kurangi animasi" = %s', async (_label, isReduced, duration) => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(isReduced)
    const createSpy = jest.spyOn(PanResponder, 'create')
    const timingSpy = jest.spyOn(Animated, 'timing')
    const getLastDuration = () => timingSpy.mock.calls.at(-1)?.[1].duration

    await render(buildSheet(true, jest.fn()))
    expect(getLastDuration()).toBe(duration.open)

    timingSpy.mockClear()
    await releaseSwipe(createSpy, { dy: 20, vy: 0 })
    expect(timingSpy).toHaveBeenCalledTimes(1)
    expect(getLastDuration()).toBe(duration.close)

    await screen.rerender(buildSheet(false, jest.fn()))
    expect(getLastDuration()).toBe(duration.close)
  })

  it('tidak merender apa pun saat tertutup', async () => {
    await render(buildSheet(false, jest.fn()))

    expect(screen.queryByText('Isi sheet')).toBeNull()
  })

  it('mewarnai latar dengan token `scrim`', async () => {
    await render(buildSheet(true, jest.fn()))

    const backdrop = screen.getByRole('button', { name: 'Tutup' })

    expect(backdrop.props.className.split(' ')).toContain('bg-scrim')
  })

  it('meminta tutup saat latar diketuk', async () => {
    const onClose = jest.fn()
    await render(buildSheet(true, onClose))

    await fireEvent.press(screen.getByRole('button', { name: 'Tutup' }))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('hilang setelah gerak tutup selesai', async () => {
    await render(buildSheet(true, jest.fn()))
    expect(screen.getByText('Isi sheet')).toBeOnTheScreen()

    await screen.rerender(buildSheet(false, jest.fn()))

    await waitFor(() => expect(screen.queryByText('Isi sheet')).toBeNull())
  })
})
