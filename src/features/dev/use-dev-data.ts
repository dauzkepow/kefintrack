/** State tombol data uji: konfirmasi, pekerjaan berjalan, dan hasilnya. */
import { useRef, useState } from 'react'

import { DEV_TEXT } from '@/constants/dev-texts'
import { getDatabase } from '@/db/client'
import { measureReads, measureTime } from '@/features/dev/measure-reads'
import { toErrorCode } from '@/lib/errors'
import { addDevData, removeDevData } from '@/services/dev-data'

// Jeda singkat agar indikator berputar tergambar sebelum JS tertahan.
const SPINNER_PAINT_DELAY_MS = 100

/** Pekerjaan yang bisa dijalankan. */
export type DevAction = 'add' | 'remove' | 'measure'

/** Pekerjaan tiap tombol; masing-masing menghasilkan kalimat hasil. */
const ACTIONS: Record<DevAction, () => Promise<string>> = {
  add: async () => {
    const { result, ms } = await measureTime(() => addDevData(getDatabase()))
    return DEV_TEXT.added(result, ms)
  },
  remove: async () => {
    const { result, ms } = await measureTime(() => removeDevData(getDatabase()))
    return DEV_TEXT.removed(result, ms)
  },
  measure: async () => {
    return DEV_TEXT.times(await measureReads(getDatabase()))
  },
}

/**
 * Menjalankan pekerjaan data uji satu per satu.
 *
 * @returns `running` pekerjaan berjalan, `message` hasil terakhir, dan `run`. Efek samping
 *   `run`: menulis atau membaca database dan mencatat kode error.
 */
export function useDevData() {
  const [running, setRunning] = useState<DevAction>()
  const [message, setMessage] = useState<string>()
  // State belum berubah saat ketukan kedua datang, jadi penanda ini yang mencegah ganda.
  const isBusy = useRef(false)

  /** Menjalankan satu pekerjaan, kecuali masih ada yang berjalan. */
  async function run(action: DevAction) {
    if (isBusy.current) return
    isBusy.current = true
    setRunning(action)
    setMessage(undefined)
    // Penulisan SQLite sinkron menahan JS, jadi putaran harus sempat tergambar dulu.
    await new Promise((resolve) => setTimeout(resolve, SPINNER_PAINT_DELAY_MS))
    try {
      setMessage(await ACTIONS[action]())
    } catch (error) {
      console.warn(toErrorCode(error))
      setMessage(DEV_TEXT.failed)
    }
    isBusy.current = false
    setRunning(undefined)
  }

  return { running, message, run }
}
