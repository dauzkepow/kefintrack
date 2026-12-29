/** Keadaan gerbang kunci: layar mana yang tampil dan apakah aplikasi pernah dibuka. */
import { useCallback, useEffect, useState } from 'react'

import { getDatabase } from '@/db/client'
import { useAwayLock } from '@/features/kunci/use-away-lock'
import { toErrorCode } from '@/lib/errors'
import { getStartupState, type StartupState } from '@/services/auth'

/** Tahap gerbang kunci; `reset` berarti membuat PIN baru setelah biometrik lolos. */
export type LockPhase = 'loading' | 'failed' | 'unlocked' | 'reset' | StartupState

/**
 * Menentukan layar pembuka dan mengunci ulang setelah ditinggal.
 *
 * @returns `phase` tahap sekarang; `hasOpened` PIN pernah benar sejak aplikasi dimulai;
 *   `isAway` aplikasi di belakang; `open` membuka; `retry` membaca ulang;
 *   `startNewPin` ke layar Buat PIN; `markLost` ke layar PIN hilang; `resetPin` ke Buat PIN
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
    // `reset` ikut dikunci: verifikasi biometriknya tidak boleh berlaku untuk orang berikutnya.
    setPhase((current) => (current === 'unlocked' || current === 'reset' ? 'locked' : current))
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
    startNewPin: () => setPhase('create'),
    markLost: () => setPhase('lost'),
    resetPin: () => setPhase('reset'),
    // Isi aplikasi dilepas agar tidak ada data atau isian lama yang tersisa di memori.
    restart: () => {
      setHasOpened(false)
      setPhase('create')
    },
  }
}
