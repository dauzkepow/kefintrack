/**
 * Token desain untuk NativeWind (DESIGN bagian 2). Warna dan ukuran huruf
 * sengaja mengganti (bukan menambah) bawaan Tailwind, supaya kelas di luar
 * token tidak menghasilkan gaya apa pun.
 */
const colors = require('./src/constants/colors')

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  // Di Android, tebal huruf dipilih lewat nama file font, bukan `fontWeight` (DESIGN 2.2).
  corePlugins: { fontWeight: false },
  theme: {
    colors: { transparent: 'transparent', ...colors },
    fontSize: {
      caption: ['14px', '20px'],
      body: ['16px', '24px'],
      subtitle: ['18px', '26px'],
      title: ['22px', '30px'],
      amount: ['28px', '36px'],
      input: ['36px', '44px'],
    },
    fontFamily: {
      medium: ['PlusJakartaSans_500Medium'],
      semibold: ['PlusJakartaSans_600SemiBold'],
      bold: ['PlusJakartaSans_700Bold'],
      extrabold: ['PlusJakartaSans_800ExtraBold'],
    },
    extend: {
      minHeight: { button: '52px', 'button-large': '72px' },
      // Tombol angka PIN 72x64 (DESIGN L-01).
      width: { 'pin-key': '72px', shutter: '72px', thumbnail: '72px' },
      // Tombol potret bulat (DESIGN L-10); foto kecil di form hasil scan (L-07).
      height: { shutter: '72px', thumbnail: '72px' },
    },
  },
}
