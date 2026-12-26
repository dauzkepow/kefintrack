/** Test AppError dan pengubahan error menjadi kode. */
import { AppError, toErrorCode } from '@/lib/errors'

describe('AppError', () => {
  it('menyimpan kode dan nama isian', () => {
    const error = new AppError('AMOUNT_REQUIRED', 'amount')

    expect(error).toBeInstanceOf(Error)
    expect(error).toMatchObject({ name: 'AppError', code: 'AMOUNT_REQUIRED', field: 'amount' })
  })
})

describe('toErrorCode', () => {
  it('mengambil kode dari AppError', () => {
    expect(toErrorCode(new AppError('DB_WRITE_FAILED'))).toBe('DB_WRITE_FAILED')
  })

  it.each([new Error('disk penuh'), 'teks', null, undefined])(
    'menganggap %p sebagai UNKNOWN',
    (error) => {
      expect(toErrorCode(error)).toBe('UNKNOWN')
    },
  )
})
