/** Konfigurasi Metro: menyertakan stylesheet NativeWind saat membundel. */
const { getDefaultConfig } = require('expo/metro-config')
const { withNativeWind } = require('nativewind/metro')

const config = getDefaultConfig(__dirname)
// File migrasi drizzle berakhiran .sql ikut dibundel.
config.resolver.sourceExts.push('sql')

module.exports = withNativeWind(config, {
  input: './src/global.css',
  // Bawaan NativeWind di HP 14; DESIGN memakai skala Tailwind dengan 1rem = 16.
  inlineRem: 16,
})
