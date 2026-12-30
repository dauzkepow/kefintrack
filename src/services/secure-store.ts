/**
 * Baca dan tulis SecureStore dengan error aplikasi, dipakai `auth` dan `settings`. Error asli
 * sengaja dibuang karena pesannya bisa memuat nilai rahasia.
 */
import { getItemAsync, setItemAsync } from 'expo-secure-store'

import { AppError } from '@/lib/errors'

/**
 * Membaca satu nilai SecureStore.
 *
 * @param key nama nilai.
 * @returns isinya, atau `null` bila belum ada.
 * @throws `AppError('DB_READ_FAILED')`; pesan asli dibuang.
 */
export async function readSecure(key: string): Promise<string | null> {
  try {
    return await getItemAsync(key)
  } catch {
    throw new AppError('DB_READ_FAILED')
  }
}

/**
 * Menulis satu nilai SecureStore.
 *
 * @param key nama nilai.
 * @param value isi baru.
 * @returns selesai bila tertulis; efek samping: menulis SecureStore.
 * @throws `AppError('DB_WRITE_FAILED')`; pesan asli dibuang.
 */
export async function writeSecure(key: string, value: string): Promise<void> {
  try {
    await setItemAsync(key, value)
  } catch {
    throw new AppError('DB_WRITE_FAILED')
  }
}
