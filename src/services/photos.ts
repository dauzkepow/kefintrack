/**
 * Foto nota (API.md bagian 3, PRD F-04): pengecilan, foto sementara, dan foto permanen.
 *
 * Foto sementara berada di folder cache aplikasi dan dihapus begitu tidak dipakai. Foto
 * transaksi yang tersimpan berada di folder dokumen aplikasi: tidak disapu, tidak dibersihkan
 * sistem saat penyimpanan menipis, dan tidak ikut cadangan awan. Database hanya menyimpan nama
 * filenya (`photoFile`), karena alamat folder aplikasi bisa berubah.
 */
import { randomUUID } from 'expo-crypto'
import { Directory, File, Paths } from 'expo-file-system'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'

import { AppError } from '@/lib/errors'

/** Sisi terpanjang foto nota dalam piksel (PRD F-04). */
export const PHOTO_MAX_SIDE = 1280
/** Kualitas JPEG foto nota (70%). */
export const PHOTO_QUALITY = 0.7

// Nama folder di cache yang dipakai `expo-camera` dan `expo-image-manipulator` di Android.
const TEMP_FOLDERS = ['Camera', 'ImageManipulator']
// Folder foto permanen di dalam folder dokumen aplikasi.
const PHOTO_FOLDER = 'receipts'
// Nama dari database diperiksa agar isian seperti "../x" tidak pernah keluar dari folder foto.
const PHOTO_FILE_PATTERN = /^[\w-]+\.jpg$/

/** Menunjuk folder foto permanen. */
const getPhotoFolder = () => new Directory(Paths.document, PHOTO_FOLDER)

/**
 * Menghapus satu file foto, umumnya sementara. Gagal hapus tidak dilempar, agar tidak
 * menghalangi alur scan; sisa foto sementara disapu `clearTempPhotos`.
 *
 * @param uri alamat file foto.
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

/**
 * Menyalin foto sementara menjadi foto permanen. Disalin, bukan dipindah, agar form masih
 * memegang fotonya bila penyimpanan transaksi gagal dan diulang.
 *
 * @param tempUri alamat foto sementara.
 * @returns `photoFile`, nama file yang disimpan di database. Efek samping: menulis file.
 * @throws `AppError('UNKNOWN')` bila gagal disalin (misalnya penyimpanan penuh); tidak ada
 *   file sisa.
 */
export async function keepPhoto(tempUri: string): Promise<string> {
  const photoFile = `${randomUUID()}.jpg`
  try {
    getPhotoFolder().create({ intermediates: true, idempotent: true })
    await new File(tempUri).copy(new File(getPhotoFolder(), photoFile))
  } catch {
    deletePhoto(photoFile)
    throw new AppError('UNKNOWN')
  }
  return photoFile
}

/**
 * Mencari foto permanen sebuah transaksi.
 *
 * @param photoFile nama file dari database.
 * @returns alamat foto, atau `null` bila file tidak ada atau tidak bisa diperiksa. Efek
 *   samping: mencatat kode error bila gagal.
 */
export function findPhoto(photoFile: string): string | null {
  if (!PHOTO_FILE_PATTERN.test(photoFile)) return null
  try {
    const file = new File(getPhotoFolder(), photoFile)
    return file.exists ? file.uri : null
  } catch {
    console.warn('UNKNOWN')
    return null
  }
}

/**
 * Menghapus satu foto permanen. Gagal hapus tidak dilempar, karena transaksinya sudah terhapus.
 *
 * @param photoFile nama file dari database.
 * @returns tanpa nilai. Efek samping: menghapus file.
 */
export function deletePhoto(photoFile: string): void {
  const uri = findPhoto(photoFile)
  if (uri) discardTempPhoto(uri)
}

/**
 * Menghapus semua foto permanen, dipakai saat menghapus seluruh data.
 *
 * @returns tanpa nilai. Efek samping: menghapus folder foto.
 * @throws `AppError('UNKNOWN')` bila gagal, agar pengguna tidak mengira foto sudah hilang.
 */
export function deleteAllPhotos(): void {
  try {
    const folder = getPhotoFolder()
    if (folder.exists) folder.delete()
  } catch {
    throw new AppError('UNKNOWN')
  }
}
