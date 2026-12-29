/** Test waktu sekarang berganti sendiri setelah tengah malam. */
import { act, renderHook } from '@testing-library/react-native'

import { useNow } from '@/features/transaksi/use-now'
import { formatDate } from '@/lib/date-time'

const BEFORE_MIDNIGHT = new Date(2026, 11, 31, 23, 59).getTime()
const MINUTE = 60 * 1000
const DAY = 24 * 60 * MINUTE

afterEach(() => jest.useRealTimers())

it('mengganti "Hari ini" setelah tengah malam, juga malam berikutnya', async () => {
  jest.useFakeTimers({ now: BEFORE_MIDNIGHT })
  const { result } = await renderHook(() => useNow())
  expect(formatDate(BEFORE_MIDNIGHT, result.current)).toBe('Hari ini')

  await act(async () => jest.advanceTimersByTime(MINUTE))
  expect(formatDate(BEFORE_MIDNIGHT, result.current)).toBe('Kemarin')

  await act(async () => jest.advanceTimersByTime(DAY))
  expect(formatDate(BEFORE_MIDNIGHT, result.current)).toBe('Kam, 31 Des 2026')
})
