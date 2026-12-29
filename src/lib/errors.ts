/** Kode error dan kelas error bersama (API.md bagian 1 dan 2). */

/** Semua kode error aplikasi. Teks untuk pengguna tidak disimpan di sini, tetapi di constants/. */
export type ErrorCode =
  | 'AMOUNT_REQUIRED'
  | 'AMOUNT_TOO_LARGE'
  | 'DATE_IN_FUTURE'
  | 'CATEGORY_NAME_REQUIRED'
  | 'CATEGORY_NAME_TAKEN'
  | 'CATEGORY_PROTECTED'
  | 'NICKNAME_REQUIRED'
  | 'QUEUE_INCOMPLETE'
  | 'DB_READ_FAILED'
  | 'DB_WRITE_FAILED'
  | 'ERASE_INCOMPLETE'
  | 'PIN_WRONG'
  | 'PIN_LOCKED'
  | 'PIN_MISMATCH'
  | 'OFFLINE'
  | 'CAMERA_DENIED'
  | 'KEY_MISSING'
  | 'KEY_INVALID'
  | 'QUOTA_EXCEEDED'
  | 'TIMEOUT'
  | 'GOOGLE_AUTH_EXPIRED'
  | 'DRIVE_FULL'
  | 'BACKUP_INVALID'
  | 'EXPORT_EMPTY'
  | 'RANGE_INVALID'
  | 'STORAGE_FULL'
  | 'EXPORT_FAILED'
  | 'UNKNOWN'

/**
 * Error yang dilempar service saat sebuah operasi gagal.
 * Parameter: `code` penyebab gagal; `field` nama isian yang salah, bila ada.
 */
export class AppError extends Error {
  readonly code: ErrorCode
  readonly field?: string

  /**
   * Membuat error aplikasi.
   * Parameter: `code` penyebab gagal, juga dipakai sebagai `message`; `field` nama isian yang salah.
   * Kembali: instance `AppError`. Tanpa efek samping.
   */
  constructor(code: ErrorCode, field?: string) {
    super(code)
    this.name = 'AppError'
    this.code = code
    this.field = field
  }
}

/**
 * Mengubah error apa pun menjadi kode yang bisa ditampilkan layar.
 * Parameter: `error` nilai yang ditangkap `catch`.
 * Kembali: kode milik `AppError`, atau `UNKNOWN` untuk error lain.
 */
export function toErrorCode(error: unknown): ErrorCode {
  return error instanceof AppError ? error.code : 'UNKNOWN'
}
