/** Hook penyiapan database saat aplikasi mulai, termasuk coba lagi setelah gagal. */
import { useEffect, useState } from 'react'

import { prepareDatabase } from '@/db/client'
import type { ErrorCode } from '@/lib/errors'

// Diketik agar salah tulis kode ketahuan saat build.
const SETUP_ERROR_CODE: ErrorCode = 'DB_WRITE_FAILED'

/** Tahap penyiapan database. */
export type DatabaseStatus = 'preparing' | 'ready' | 'failed'

/**
 * Menjalankan migrasi dan isi awal sekali saat dipasang.
 *
 * @returns `status` tahap penyiapan, dan `retry` untuk mengulang setelah gagal.
 *   Efek samping: menulis ke database, dan mencatat kode error bila gagal.
 */
export function useDatabaseSetup() {
  const [status, setStatus] = useState<DatabaseStatus>('preparing')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    prepareDatabase()
      .then(() => setStatus('ready'))
      .catch(() => {
        // Hanya kode yang dicatat, karena pesan asli SQLite bisa memuat isi data.
        console.warn(SETUP_ERROR_CODE)
        setStatus('failed')
      })
  }, [attempt])

  /** Mengulang penyiapan: kembali ke tahap memuat, lalu menjalankan efek lagi. */
  const retry = () => {
    setStatus('preparing')
    setAttempt((previous) => previous + 1)
  }

  return { status, retry }
}
