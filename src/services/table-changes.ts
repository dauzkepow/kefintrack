/** Pemberitahuan perubahan tabel dari SQLite, digabung agar perubahan massal dibaca sekali. */
import { addDatabaseChangeListener } from 'expo-sqlite'

/** Jeda tenang sebelum perubahan dianggap selesai; tidak terasa oleh pengguna. */
export const CHANGE_QUIET_MS = 50

/**
 * Mendengarkan perubahan satu tabel. expo-sqlite mengirim satu kejadian per baris, jadi
 * kejadian yang beruntun digabung menjadi satu panggilan sesudah tidak ada kejadian baru
 * selama `CHANGE_QUIET_MS`.
 *
 * @param tableName nama tabel SQLite.
 * @param onChange dipanggil sekali per rentetan perubahan.
 * @returns fungsi berhenti mendengarkan, yang juga membatalkan panggilan tertunda.
 */
export function watchTable(
  tableName: 'transactions' | 'categories',
  onChange: () => void,
): () => void {
  let pending: ReturnType<typeof setTimeout> | undefined
  const subscription = addDatabaseChangeListener((event) => {
    if (event.tableName !== tableName) return
    clearTimeout(pending)
    pending = setTimeout(onChange, CHANGE_QUIET_MS)
  })

  return () => {
    clearTimeout(pending)
    subscription.remove()
  }
}
