/** State tombol data uji: konfirmasi, pekerjaan berjalan, dan hasilnya. */
import { useRef, useState } from 'react'

import { DEV_TEXT } from '@/constants/dev-texts'
import { getDatabase } from '@/db/client'
import { measureReads, timed } from '@/features/dev/measure-reads'
import { toErrorCode } from '@/lib/errors'
import { addDevData, removeDevData } from '@/services/dev-data'

/** Pekerjaan yang bisa dijalankan. */
export type DevAction = 'add' | 'remove' | 'measure'

/** Pekerjaan tiap tombol; masing-masing menghasilkan kalimat hasil. */
const ACTIONS: Record<DevAction, () => Promise<string>> = {
  add: async () => {
    const { result, ms } = await timed(() => addDevData(getDatabase()))
    return DEV_TEXT.added(result, ms)
  },
  remove: async () => {
    const { result, ms } = await timed(() => removeDevData(getDatabase()))
    return DEV_TEXT.removed(result, ms)
  },
  measure: async () => {
    const { rows, listMs, monthMs, yearMs } = await measureReads(getDatabase())
    return DEV_TEXT.times(rows, listMs, monthMs, yearMs)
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
    await new Promise((resolve) => setTimeout(resolve, 100))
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
