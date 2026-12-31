/** Penyaring tautan `kefintrack://` dari luar aplikasi. */

/** Jalur layar yang boleh dibuka lewat tautan; harus sama dengan isi `src/app/`. */
const LINKABLE_PATHS = [
  /^transaksi$/,
  /^transaksi\/[^/]+$/,
  /^transaksi-form$/,
  /^kategori$/,
  /^kamera$/,
  /^ganti-pin$/,
  /^pengaturan$/,
  /^tanya$/,
]

/**
 * Mengambil jalur dari tautan, tanpa skema, parameter, dan garis miring pinggir.
 *
 * @param link tautan penuh atau jalur.
 * @returns misalnya `transaksi/1`; kosong untuk Beranda. Tanpa efek samping.
 */
function pathOf(link: string): string {
  return link
    .replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
    .replace(/[?#].*$/, '')
    .replace(/^\/+|\/+$/g, '')
}

/**
 * Menentukan tujuan sebuah tautan.
 *
 * Tautan ke Beranda atau ke jalur tak dikenal yang datang saat aplikasi sudah terbuka
 * diabaikan: keduanya melepas form terisi tanpa dialog, dan jalur tak dikenal menampilkan
 * layar bawaan di luar gerbang kunci.
 *
 * @param link tautan yang diterima.
 * @param isInitial tautan itu yang membuka aplikasi.
 * @returns tautan untuk diteruskan, `/` untuk Beranda, atau kosong agar diabaikan.
 *   Tanpa efek samping.
 */
export function resolveSystemPath(link: string, isInitial: boolean): string {
  const path = pathOf(link)
  if (LINKABLE_PATHS.some((pattern) => pattern.test(path))) return link
  if (!isInitial) return ''
  return path === '' ? link : '/'
}
