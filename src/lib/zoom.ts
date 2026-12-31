/** Hitungan perbesar dan geser foto dengan jari. Fungsi murni. */

/** Ukuran pas layar. */
export const MIN_ZOOM = 1
/** Perbesaran terbesar; cukup untuk membaca huruf kecil di nota. */
export const MAX_ZOOM = 4

/** Keadaan tampilan foto: skala dan geseran dari tengah, dalam dp. */
export type ZoomView = { scale: number; x: number; y: number }

/** Posisi jari: total geseran sejak sentuhan pertama, dan jarak dua jari (0 bila satu jari). */
export type Fingers = { dx: number; dy: number; distance: number }

/** Ukuran area foto dalam dp. */
export type ViewSize = { width: number; height: number }

/** Membatasi geseran agar foto yang diperbesar tidak bisa dibawa keluar layar. */
function clampOffset(offset: number, scale: number, length: number): number {
  const limit = (length * (scale - MIN_ZOOM)) / 2
  return Math.min(Math.max(offset, -limit), limit) || 0
}

/**
 * Menghitung tampilan baru dari gerak jari.
 *
 * @param start tampilan saat jumlah jari terakhir berubah.
 * @param gesture posisi jari `from` saat itu dan `to` sekarang.
 * @param size ukuran area foto.
 * @returns tampilan dengan skala 1 sampai 4; pada skala 1 foto selalu di tengah.
 */
export function getNextZoomView(
  start: ZoomView,
  { from, to }: { from: Fingers; to: Fingers },
  size: ViewSize,
): ZoomView {
  const ratio = from.distance > 0 && to.distance > 0 ? to.distance / from.distance : 1
  const scale = Math.min(Math.max(start.scale * ratio, MIN_ZOOM), MAX_ZOOM)
  return {
    scale,
    x: clampOffset(start.x + to.dx - from.dx, scale, size.width),
    y: clampOffset(start.y + to.dy - from.dy, scale, size.height),
  }
}
