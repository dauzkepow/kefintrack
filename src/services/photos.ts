/**
 * Foto nota (API.md bagian 3, PRD F-04): pengecilan dan pembersihan foto sementara.
 *
 * Foto sementara berada di folder cache aplikasi dan dihapus begitu tidak dipakai.
 * Penyimpanan permanen (`keepPhoto`, `deletePhoto`) menyusul bersama task 26.
 */
import { Directory, File, Paths } from 'expo-file-system'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'

import { AppError } from '@/lib/errors'

/** Sisi terpanjang foto nota dalam piksel (PRD F-04). */
export const PHOTO_MAX_SIDE = 1280
/** Kualitas JPEG foto nota (70%). */
export const PHOTO_QUALITY = 0.7

// Nama folder di cache yang dipakai `expo-camera` dan `expo-image-manipulator` di Android.
const TEMP_FOLDERS = ['Camera', 'ImageManipulator']

/**
 * Menghapus satu foto sementara. Gagal hapus tidak dilempar, agar tidak menghalangi alur scan;
 * sisanya disapu `clearTempPhotos`.
 *
 * @param uri alamat file foto sementara.
 * @returns tanpa nilai. Efek samping: menghapus file.
 */
export function discardTempPhoto(uri: string): void {
  try {
    const file = new File(uri)
    if (file.exists) file.delete()
  } catch {
    console.warn('UNKNOWN')
  }
}

/**
 * Membaca isi foto sementara untuk dikirim ke Gemini.
 *
 * @param uri alamat foto sementara.
 * @returns isi file dalam base64. Tanpa efek samping.
 * @throws `AppError('UNKNOWN')` bila file tidak bisa dibaca.
 */
export async function readPhotoBase64(uri: string): Promise<string> {
  try {
    return await new File(uri).base64()
  } catch {
    throw new AppError('UNKNOWN')
  }
}

/**
 * Menghapus semua sisa foto sementara, misalnya bila aplikasi ditutup paksa saat memotret.
 * Hanya boleh dipanggil saat tidak ada scan yang berjalan.
 *
 * @returns tanpa nilai. Efek samping: menghapus folder foto di cache.
 */
export function clearTempPhotos(): void {
  for (const name of TEMP_FOLDERS) {
    try {
      const folder = new Directory(Paths.cache, name)
      if (folder.exists) folder.delete()
    } catch {
      console.warn('UNKNOWN')
    }
  }
}

/**
 * Mengecilkan foto agar sisi terpanjangnya paling besar 1280 piksel dan menyimpannya sebagai
 * JPEG 70%. Foto yang sudah kecil tidak diperbesar.
 *
 * @param uri alamat foto asli dari kamera.
 * @returns alamat foto sementara hasil pengecilan.
 *   Efek samping: menulis file baru, melepas objek gambar native, dan selalu menghapus foto
 *   asli, juga saat gagal.
 * @throws `AppError('UNKNOWN')` bila foto tidak bisa diolah.
 */
export async function preparePhoto(uri: string): Promise<string> {
  // Bitmap native besar, jadi dilepas langsung tanpa menunggu pembersih memori.
  const nativeObjects: { release: () => void }[] = []
  try {
    const context = ImageManipulator.manipulate(uri)
    nativeObjects.push(context)
    // Dirender dulu karena ukuran asli menentukan sisi mana yang dibatasi.
    const original = await context.renderAsync()
    nativeObjects.push(original)
    const { width, height } = original
    if (Math.max(width, height) > PHOTO_MAX_SIDE) {
      context.resize(width >= height ? { width: PHOTO_MAX_SIDE } : { height: PHOTO_MAX_SIDE })
    }
    const image = await context.renderAsync()
    nativeObjects.push(image)
    const saved = await image.saveAsync({ compress: PHOTO_QUALITY, format: SaveFormat.JPEG })
    return saved.uri
  } catch {
    throw new AppError('UNKNOWN')
  } finally {
    // Lebih dulu dihapus: `release` yang melempar tidak boleh menyisakan foto asli.
    discardTempPhoto(uri)
    for (const nativeObject of nativeObjects) nativeObject.release()
  }
}
