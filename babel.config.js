/**
 * Konfigurasi Babel: preset Expo ditambah NativeWind agar prop `className` diproses,
 * dan inline-import agar isi file migrasi .sql menjadi teks di dalam bundel.
 */

/**
 * Menyusun konfigurasi Babel. Efek samping: hasilnya disimpan di cache Babel.
 *
 * @param api API konfigurasi Babel.
 * @returns preset dan plugin yang dipakai.
 */
module.exports = function (api) {
  api.cache(true)
  return {
    presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  }
}
