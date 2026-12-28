/** Penyeragam error operasi database untuk semua service. */
import { AppError, type ErrorCode } from '@/lib/errors'

/**
 * Menjalankan operasi database dan menyeragamkan errornya.
 *
 * @param failureCode kode untuk error selain `AppError`.
 * @param operation operasi database sinkron.
 * @returns hasil `operation`.
 * @throws `AppError` dari `operation` apa adanya, atau `AppError(failureCode)`.
 */
export function runQuery<Result>(failureCode: ErrorCode, operation: () => Result): Result {
  try {
    return operation()
  } catch (error) {
    if (error instanceof AppError) throw error
    throw new AppError(failureCode)
  }
}
