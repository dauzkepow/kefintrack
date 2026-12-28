/**
 * Token warna DESIGN 2.1, satu-satunya tempat kode hex di aplikasi.
 * Ditulis sebagai CommonJS karena dipakai juga oleh `tailwind.config.js`.
 */
module.exports = {
  bg: '#F5F7FC',
  surface: { DEFAULT: '#FFFFFF', muted: '#EBEEF6' },
  // Warna `text` dengan alpha 40% (66 heksa = 102/255): latar gelap di balik sheet.
  scrim: '#141A2E66',
  disabled: '#C5CBDA',
  border: '#7A8299',
  text: { DEFAULT: '#141A2E', muted: '#525A70' },
  primary: { DEFAULT: '#2F52E0', pressed: '#2440B8', soft: '#E4EAFF' },
  secondary: '#0E7C9E',
  success: { DEFAULT: '#0F7A4A', soft: '#E3F5EC' },
  warning: { DEFAULT: '#8A5300', soft: '#FFF1D6' },
  danger: { DEFAULT: '#B3261E', soft: '#FDE9E7' },
  hero: { from: '#3B5BDB', to: '#2440B8' },
  chart: {
    1: '#2F52E0',
    2: '#0E7C9E',
    3: '#C2410C',
    4: '#B8336A',
    5: '#0F7A4A',
    6: '#8A6D00',
    other: '#7A8299',
  },
}
