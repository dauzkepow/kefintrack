/** Test batas 1 menit, termasuk jam yang dimanipulasi dan HP yang tidur. */
import { isAwayTooLong } from '@/lib/lock-timing'

const LEFT = { wall: 1_800_000_000_000, monotonic: 5_000 }

/** Waktu kembali setelah selisih tertentu pada tiap jam. */
const after = (wall: number, monotonic: number) => ({
  wall: LEFT.wall + wall,
  monotonic: LEFT.monotonic + monotonic,
})

it.each([
  ['59,999 detik', 59_999, 59_999, false],
  ['tepat 60 detik', 60_000, 60_000, true],
  ['HP tidur (jam monoton berhenti)', 3_600_000, 10, true],
  ['jam HP dimundurkan', -1, 1_000, true],
  ['jam HP ditahan tetapi jam monoton jalan', 1_000, 60_000, true],
])('%s', (_label, wall, monotonic, expected) => {
  expect(isAwayTooLong(LEFT, after(wall, monotonic))).toBe(expected)
})
