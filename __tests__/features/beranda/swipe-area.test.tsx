/** Test SwipeArea dengan urutan event responder seperti di HP, memakai PanResponder asli. */
import { act, render, screen } from '@testing-library/react-native'
import { Text } from 'react-native'

import { SwipeArea } from '@/features/beranda/swipe-area'

/** Posisi jari relatif terhadap titik sentuh awal, dalam dp, dan waktunya dalam milidetik. */
type Point = { x: number; y?: number; time: number }

const START_TIME = 1000

/** Membuat event responder satu jari yang bergerak dari `previous` ke `current`. */
function touchEvent(previous: Point, current: Point) {
  const record = {
    touchActive: true,
    startPageX: 0,
    startPageY: 0,
    startTimeStamp: START_TIME,
    previousPageX: previous.x,
    previousPageY: previous.y ?? 0,
    previousTimeStamp: START_TIME + previous.time,
    currentPageX: current.x,
    currentPageY: current.y ?? 0,
    currentTimeStamp: START_TIME + current.time,
  }
  return {
    nativeEvent: { touches: [{}] },
    touchHistory: {
      touchBank: [record],
      numberActiveTouches: 1,
      indexOfSingleActiveTouch: 0,
      mostRecentTimeStamp: record.currentTimeStamp,
    },
  }
}

/**
 * Menjalankan satu gestur seperti sistem responder: sentuh, tawarkan tiap gerak sampai
 * diambil alih (grant), teruskan sisanya sebagai gerak responder, lalu lepas.
 *
 * @param path posisi jari setelah titik sentuh awal.
 * @returns `true` bila area mengambil alih gestur.
 */
async function drag(path: Point[]) {
  const handlers = screen.getByTestId('swipe-area').props
  let previous: Point = { x: 0, time: 0 }
  let isGranted = false

  await act(async () => {
    handlers.onStartShouldSetResponderCapture(touchEvent(previous, previous))
    for (const point of path) {
      const event = touchEvent(previous, point)
      previous = point
      if (isGranted) {
        handlers.onResponderMove(event)
      } else if (handlers.onMoveShouldSetResponderCapture(event)) {
        isGranted = true
        handlers.onResponderGrant(event)
        // Sistem responder mengirim gerak yang sama ke pemilik baru; harus tidak terhitung dua kali.
        handlers.onResponderMove(event)
      }
    }
    if (isGranted) handlers.onResponderRelease(touchEvent(previous, previous))
  })

  return isGranted
}

/** Lintasan lurus ke `dx`,`dy` dalam langkah sama besar, `duration` milidetik tiap langkah. */
function line(dx: number, { dy = 0, steps = 10, duration = 40 } = {}): Point[] {
  return Array.from({ length: steps }, (_unused, i) => ({
    x: (dx * (i + 1)) / steps,
    y: (dy * (i + 1)) / steps,
    time: duration * (i + 1),
  }))
}

/** Merender area usap dan mengembalikan pengintai `onShift`. */
async function renderArea() {
  const onShift = jest.fn()
  await render(
    <SwipeArea onShift={onShift}>
      <Text>isi</Text>
    </SwipeArea>,
  )
  return onShift
}

it.each([
  [60, -1],
  [-60, 1],
  [48, -1],
  [90, -1],
])('usapan pelan %d dp menggeser ke arah %d, sekali saja', async (dx, step) => {
  const onShift = await renderArea()

  await drag(line(dx))

  expect(onShift.mock.calls).toEqual([[step]])
})

it.each([
  [40, -1],
  [-40, 1],
])('jentikan cepat %d dp menggeser ke arah %d', async (dx, step) => {
  const onShift = await renderArea()

  await drag(line(dx, { steps: 2, duration: 16 }))

  expect(onShift.mock.calls).toEqual([[step]])
})

it('usapan pendek dan pelan diambil alih tetapi tidak menggeser', async () => {
  const onShift = await renderArea()

  await expect(drag(line(40))).resolves.toBe(true)

  expect(onShift).not.toHaveBeenCalled()
})

it('jari yang berbalik cepat ke titik awal tidak menggeser', async () => {
  const onShift = await renderArea()

  await drag([...line(40), { x: 20, time: 416 }])

  expect(onShift).not.toHaveBeenCalled()
})

it.each([
  ['gulir tegak', 10, 200],
  ['gulir miring', 60, 80],
  ['ketukan bergeser sedikit', 10, 2],
])('%s tidak diambil alih', async (_name, dx, dy) => {
  const onShift = await renderArea()

  await expect(drag(line(dx, { dy }))).resolves.toBe(false)

  expect(onShift).not.toHaveBeenCalled()
})

it('jarak gestur sebelumnya tidak terbawa ke gestur berikutnya', async () => {
  const onShift = await renderArea()

  await drag(line(40))
  await drag(line(20))

  expect(onShift).not.toHaveBeenCalled()
})
