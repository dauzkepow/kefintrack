/** Konfigurasi Metro: menyertakan stylesheet NativeWind saat membundel. */
const { getDefaultConfig } = require('expo/metro-config')
const { withNativeWind } = require('nativewind/metro')

module.exports = withNativeWind(getDefaultConfig(__dirname), {
  input: './src/global.css',
  // Bawaan NativeWind di HP 14; DESIGN memakai skala Tailwind dengan 1rem = 16.
  inlineRem: 16,
})
