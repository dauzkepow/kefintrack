/** Test bahwa hapus massal hanya membuat daftar dibaca ulang sekali. */
import { act, renderHook } from '@testing-library/react-native'

import { useCoalescedQuery } from '@/features/database/use-coalesced-query'
import { CHANGE_QUIET_MS } from '@/services/table-changes'

const mockListeners = new Set<(event: { tableName: string }) => void>()

jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: (listener: (event: { tableName: string }) => void) => {
    mockListeners.add(listener)
    return { remove: () => mockListeners.delete(listener) }
  },
}))

beforeEach(() => {
  jest.useFakeTimers()
  mockListeners.clear()
})

afterEach(() => jest.useRealTimers())

it('membaca saat dipasang, lalu sekali untuk 5.000 perubahan', async () => {
  const read = jest.fn()
  const query: PromiseLike<number[]> = {
    then: (onRows) => {
      read()
      return Promise.resolve([1]).then(onRows)
    },
  }
  const { result } = await renderHook(() => useCoalescedQuery(query, 'transactions'))
  expect(read).toHaveBeenCalledTimes(1)

  await act(async () => {
    for (let i = 0; i < 5_000; i += 1) {
      mockListeners.forEach((listener) => listener({ tableName: 'transactions' }))
    }
    await jest.advanceTimersByTimeAsync(CHANGE_QUIET_MS)
  })

  expect(read).toHaveBeenCalledTimes(2)
  expect(result.current.data).toEqual([1])
})
