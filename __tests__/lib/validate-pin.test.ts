/** Test bentuk PIN. */
import { validatePin } from '@/lib/validate-pin'

it.each(['000000', '123456', '999999'])('menerima %p', (pin) => {
  expect(validatePin(pin)).toBeNull()
})

it.each(['', '12345', '1234567', '12345a', ' 123456', '123456\n', '１２３４５６'])(
  'menolak %p',
  (pin) => {
    expect(validatePin(pin)).toBe('UNKNOWN')
  },
)
