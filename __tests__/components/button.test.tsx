/** Test tombol: warna saat ditekan, gerak tekan 100 ms, "Kurangi animasi", dan garis fokus. */
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { CameraIcon } from 'phosphor-react-native/src/icons/Camera'
import { AccessibilityInfo, Animated } from 'react-native'

import { Button } from '@/components/button'

/** Kejadian sentuh minimal yang dibaca Pressable. */
const TOUCH_EVENT = { persist: jest.fn(), nativeEvent: { timestamp: 0 } }

/**
 * Merender tombol uji dan mengembalikan elemennya.
 *
 * @param variant variasi warna tombol.
 * @returns elemen tombol.
 */
async function renderButton(variant: 'primary' | 'secondary') {
  await render(<Button label="Scan nota" icon={CameraIcon} variant={variant} />)
  return screen.getByRole('button', { name: 'Scan nota' })
}

/** Menempelkan jari pada tombol tanpa melepasnya. */
const holdDown = (button: Awaited<ReturnType<typeof renderButton>>) =>
  act(async () => button.props.onResponderGrant(TOUCH_EVENT))

describe('Button', () => {
  afterEach(() => jest.restoreAllMocks())

  it.each([
    ['primary', 'bg-primary', 'text-surface'],
    ['secondary', 'bg-primary-soft', 'text-primary-pressed'],
  ] as const)('memakai warna pressed selama %s ditekan', async (variant, background, textColor) => {
    const button = await renderButton(variant)
    expect(button.props.className.split(' ')).toContain(background)
    expect(screen.getByText('Scan nota').props.className).toContain(textColor)

    await holdDown(button)

    expect(button.props.className.split(' ')).toContain('bg-primary-pressed')
    expect(screen.getByText('Scan nota').props.className).toContain('text-surface')
  })

  it.each([
    [false, 100],
    [true, 0],
  ])('dengan "Kurangi animasi" = %s, mengecil selama %d ms', async (isReduced, duration) => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(isReduced)
    const timingSpy = jest.spyOn(Animated, 'timing')
    const button = await renderButton('primary')

    await holdDown(button)

    expect(timingSpy).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 0.97, duration }),
    )
  })

  it('menampilkan garis fokus hanya selama tombol mendapat fokus', async () => {
    const button = await renderButton('primary')
    expect(screen.queryByTestId('focus-ring')).toBeNull()

    await fireEvent(button, 'focus')
    expect(screen.getByTestId('focus-ring')).toBeOnTheScreen()

    await fireEvent(button, 'blur')
    expect(screen.queryByTestId('focus-ring')).toBeNull()
  })

  it('tetap menjalankan aksi saat diketuk', async () => {
    const onPress = jest.fn()
    await render(<Button label="Ketik" icon={CameraIcon} onPress={onPress} />)

    await fireEvent.press(screen.getByRole('button', { name: 'Ketik' }))

    expect(onPress).toHaveBeenCalledTimes(1)
  })
})

it('menolak ketukan dan menampilkan teks kerja selama memuat', async () => {
  const onPress = jest.fn()
  await render(<Button label="Menyimpan..." isLoading onPress={onPress} />)
  const button = screen.getByRole('button', { name: 'Menyimpan...' })

  await fireEvent.press(button)

  expect(onPress).not.toHaveBeenCalled()
  expect(button).toBeDisabled()
  expect(button).toBeBusy()
})
