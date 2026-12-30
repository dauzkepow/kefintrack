/** Test hitungan perbesar dan geser foto. */
import { getNextZoomView, type Fingers } from '@/lib/zoom'

const SIZE = { width: 360, height: 800 }
const FITTED = { scale: 1, x: 0, y: 0 }
const fingers = (distance: number, dx = 0, dy = 0): Fingers => ({ distance, dx, dy })

it.each([
  ['dua jari merenggang', 200, 2],
  ['dibatasi 4 kali', 1000, 4],
  ['tidak lebih kecil dari layar', 10, 1],
])('mengatur skala: %s', (_name, distance, scale) => {
  const view = getNextZoomView(FITTED, { from: fingers(100), to: fingers(distance) }, SIZE)

  expect(view.scale).toBe(scale)
})

it('menggeser foto yang diperbesar, dibatasi sampai tepinya', () => {
  const start = { scale: 2, x: 0, y: 0 }

  expect(getNextZoomView(start, { from: fingers(0), to: fingers(0, 50, -60) }, SIZE)).toEqual({
    scale: 2,
    x: 50,
    y: -60,
  })
  expect(getNextZoomView(start, { from: fingers(0), to: fingers(0, 999, -999) }, SIZE)).toEqual({
    scale: 2,
    x: 180,
    y: -400,
  })
})

it('tidak menggeser foto seukuran layar', () => {
  const view = getNextZoomView(FITTED, { from: fingers(0), to: fingers(0, 90, 90) }, SIZE)

  expect(view).toEqual(FITTED)
})

it('kembali ke tengah saat diperkecil penuh', () => {
  const view = getNextZoomView(
    { scale: 3, x: 200, y: 100 },
    { from: fingers(300), to: fingers(10) },
    SIZE,
  )

  expect(view).toEqual(FITTED)
})
