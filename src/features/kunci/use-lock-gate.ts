/** Keadaan gerbang kunci: layar mana yang tampil dan apakah aplikasi pernah dibuka. */
import { useCallback, useEffect, useState } from 'react'

import { getDatabase } from '@/db/client'
import { useAwayLock } from '@/features/kunci/use-away-lock'
import { toErrorCode } from '@/lib/errors'
import { getStartupState, type StartupState } from '@/services/auth'

/**
 * Tahap gerbang kunci. `reset` berarti membuat PIN baru setelah biometrik lolos di Lupa PIN;
 * `recover` setelah pemilik HP lolos verifikasi karena data PIN hilang.
 */
export type LockPhase = 'loading' | 'failed' | 'unlocked' | 'reset' | 'recover' | StartupState

/**
 * Menentukan tahap setelah ditinggal terlalu lama. Verifikasi yang sudah lolos tidak boleh
 * berlaku untuk orang berikutnya.
 *
 * @param current tahap sekarang.
 * @returns tahap baru. Tanpa efek samping.
 */
function lockedPhase(current: LockPhase): LockPhase {
  if (current === 'unlocked' || current === 'reset') return 'locked'
  return current === 'recover' ? 'lost' : current
}

/**
 * Menentukan layar pembuka dan mengunci ulang setelah ditinggal.
 *
 * @returns `phase` tahap sekarang; `hasOpened` PIN pernah benar sejak aplikasi dimulai;
 *   `isAway` aplikasi di belakang; `open` membuka; `retry` membaca ulang;
 *   `startNewPin` ke Buat PIN setelah pemilik HP lolos
 *   verifikasi karena data PIN hilang; `markLost` ke layar PIN hilang; `resetPin` ke Buat PIN
 *   setelah biometrik; `restart` seperti aplikasi baru setelah data dihapus.
 *   Efek samping: membaca SecureStore dan database.
 */
export function useLockGate() {
  const [phase, setPhase] = useState<LockPhase>('loading')
  const [hasOpened, setHasOpened] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    getStartupState(getDatabase())
      .then(setPhase)
      .catch((error: unknown) => {
        console.warn(toErrorCode(error))
        setPhase('failed')
      })
  }, [attempt])

  const lock = useCallback(() => {
    setPhase(lockedPhase)
  }, [])
  const isAway = useAwayLock(lock)

  /** Membuka aplikasi setelah PIN benar atau baru dibuat. */
  const open = () => {
    setHasOpened(true)
    setPhase('unlocked')
  }

  /** Membaca ulang keadaan PIN. */
  const retry = () => {
    setPhase('loading')
    setAttempt((previous) => previous + 1)
  }

  return {
    phase,
    hasOpened,
    isAway,
    open,
    retry,
    startNewPin: () => setPhase('recover'),
    markLost: () => setPhase('lost'),
    resetPin: () => setPhase('reset'),
    // Isi aplikasi dilepas agar tidak ada data atau isian lama yang tersisa di memori.
    restart: () => {
      setHasOpened(false)
      setPhase('create')
    },
  }
}
