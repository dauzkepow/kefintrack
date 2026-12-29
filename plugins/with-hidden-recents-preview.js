/**
 * Config plugin Expo: menyembunyikan isi aplikasi dari daftar aplikasi terakhir
 * (Android 13+), tanpa menghalangi screenshot biasa. Ditulis di sisi native karena
 * Android mengambil gambar pratinjau sebelum JavaScript sempat menutupi layar.
 */
const { withMainActivity } = require('expo/config-plugins')

const ANCHOR = 'super.onCreate(null)'
const CALL = 'setRecentsScreenshotEnabled(false)'
const SNIPPET = [
  ANCHOR,
  '    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {',
  `      ${CALL}`,
  '    }',
].join('\n')

/**
 * Menyisipkan larangan pratinjau ke `onCreate` milik `MainActivity.kt`. Aman diulang.
 *
 * @param {string} source isi `MainActivity.kt`.
 * @returns {string} isi baru.
 * @throws bila titik sisip tidak ada (templat Expo berubah), supaya tidak diam-diam terlewat.
 */
function hideRecentsPreview(source) {
  if (source.includes(CALL)) return source
  if (!source.includes(ANCHOR) || !source.includes('import android.os.Build\n')) {
    throw new Error('MainActivity tidak dikenali; pratinjau recent apps tidak bisa disembunyikan.')
  }
  return source.replace(ANCHOR, SNIPPET)
}

/**
 * Plugin yang dipasang di `app.config.ts`, berjalan saat `expo prebuild`.
 *
 * @param {object} config konfigurasi Expo.
 * @returns {object} konfigurasi dengan satu langkah prebuild tambahan.
 */
function withHiddenRecentsPreview(config) {
  return withMainActivity(config, (activityConfig) => {
    activityConfig.modResults.contents = hideRecentsPreview(activityConfig.modResults.contents)
    return activityConfig
  })
}

module.exports = withHiddenRecentsPreview
module.exports.hideRecentsPreview = hideRecentsPreview
