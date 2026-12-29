/** Test penggabungan pemberitahuan perubahan tabel. */
import { CHANGE_QUIET_MS, watchTable } from '@/services/table-changes'

const mockListeners = new Set<(event: { tableName: string }) => void>()

jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: (listener: (event: { tableName: string }) => void) => {
    mockListeners.add(listener)
    return { remove: () => mockListeners.delete(listener) }
  },
}))

/** Mengirim `times` kejadian, satu per baris seperti expo-sqlite. */
function emit(tableName: string, times = 1) {
  for (let i = 0; i < times; i += 1) mockListeners.forEach((listener) => listener({ tableName }))
}

beforeEach(() => {
  jest.useFakeTimers()
  mockListeners.clear()
})

afterEach(() => jest.useRealTimers())

it('10.000 kejadian beruntun menjadi satu panggilan', () => {
  const onChange = jest.fn()
  watchTable('transactions', onChange)

  emit('transactions', 10_000)
  expect(onChange).not.toHaveBeenCalled()
  jest.advanceTimersByTime(CHANGE_QUIET_MS)

  expect(onChange).toHaveBeenCalledTimes(1)
})

it('rentetan berikutnya dipanggil lagi, tabel lain diabaikan', () => {
  const onChange = jest.fn()
  watchTable('transactions', onChange)

  emit('transactions')
  jest.advanceTimersByTime(CHANGE_QUIET_MS)
  emit('categories')
  jest.advanceTimersByTime(CHANGE_QUIET_MS)
  expect(onChange).toHaveBeenCalledTimes(1)
  emit('transactions')
  jest.advanceTimersByTime(CHANGE_QUIET_MS)

  expect(onChange).toHaveBeenCalledTimes(2)
})

it('berhenti mendengarkan membatalkan panggilan tertunda', () => {
  const onChange = jest.fn()
  const stop = watchTable('transactions', onChange)

  emit('transactions')
  stop()
  jest.advanceTimersByTime(CHANGE_QUIET_MS)

  expect(onChange).not.toHaveBeenCalled()
  expect(mockListeners.size).toBe(0)
})
