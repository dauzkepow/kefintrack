/** Konfigurasi Babel: preset Expo ditambah NativeWind agar prop `className` diproses. */
module.exports = function (api) {
  api.cache(true)
  return {
    presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
  }
}
