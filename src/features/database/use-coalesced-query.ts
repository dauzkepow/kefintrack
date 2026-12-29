/** Pengganti `useLiveQuery` untuk query atas tabel yang bisa berubah ribuan baris sekaligus. */
import { useEffect, useRef, useState } from 'react'

import { watchTable } from '@/services/table-changes'

/**
 * Menjalankan query, lalu mengulanginya sekali sesudah tiap rentetan perubahan tabelnya.
 * Bentuk hasilnya sama dengan `useLiveQuery`, termasuk error yang tidak pernah dihapus.
 *
 * @param query query Drizzle yang belum dijalankan.
 * @param tableName tabel utama query itu.
 * @param version nilai yang, bila berganti, memaksa membaca ulang.
 * @returns `data` (kosong sebelum terbaca), `error`, dan `updatedAt` waktu baca terakhir.
 *   Efek samping: membaca database dan mendengarkan perubahannya.
 */
export function useCoalescedQuery<Row>(
  query: PromiseLike<Row[]>,
  tableName: Parameters<typeof watchTable>[0],
  version?: unknown,
) {
  const [data, setData] = useState<Row[]>([])
  const [error, setError] = useState<unknown>()
  const [updatedAt, setUpdatedAt] = useState<Date>()

  // `query` objek baru tiap render, jadi tidak boleh menjadi dependensi pembacaan.
  const latestQuery = useRef(query)
  // Harus di atas efek pembacaan agar efek itu memakai query render ini.
  useEffect(() => {
    latestQuery.current = query
  })

  useEffect(() => {
    let isOutdated = false
    const read = () => {
      latestQuery.current.then((rows) => {
        if (isOutdated) return
        setData(rows)
        setUpdatedAt(new Date())
      }, setError)
    }
    read()
    const stopWatching = watchTable(tableName, read)
    return () => {
      isOutdated = true
      stopWatching()
    }
  }, [tableName, version])

  return { data, error, updatedAt }
}
