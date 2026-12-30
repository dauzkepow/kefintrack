/**
 * Konfigurasi aplikasi Expo: identitas per varian, orientasi, skema tautan,
 * dan plugin. Varian dipilih lewat env `APP_VARIANT` (ARCHITECTURE bagian 8).
 */
import type { ExpoConfig } from 'expo/config'

const PRODUCTION_VARIANT = 'production'
const APPLICATION_ID = 'id.kefintrack.app'
const APP_DISPLAY_NAME = 'Kefintrack'
// Naikkan setiap APK baru untuk HP: Android menolak memasang nomor yang lebih kecil (DEPLOY.md).
const VERSION_CODE = 1
// Tidak dipakai aplikasi (SECURITY S-01). Varian uji tetap memilikinya untuk menu dev.
const UNUSED_PRODUCTION_PERMISSIONS = [
  'android.permission.SYSTEM_ALERT_WINDOW',
  'android.permission.READ_EXTERNAL_STORAGE',
  'android.permission.WRITE_EXTERNAL_STORAGE',
]
// Font dibundel ke APK supaya jalan offline; nama file menjadi nama font di Android.
const FONT_FILES = ['500Medium', '600SemiBold', '700Bold', '800ExtraBold'].map(
  (weight) => `./assets/fonts/PlusJakartaSans_${weight}.ttf`,
)

// Aplikasi hanya memotret; `expo-camera` ikut meminta mikrofon bila tidak dimatikan.
const CAMERA_PLUGIN_OPTIONS = {
  cameraPermission: 'Kefintrack memakai kamera untuk memotret nota.',
  microphonePermission: false,
  recordAudioAndroid: false,
  barcodeScannerEnabled: false,
}

/**
 * Menyusun konfigurasi Expo untuk satu varian.
 *
 * Hanya nilai persis `production` yang memakai identitas aplikasi harian.
 * Nilai lain (kosong atau salah ketik) jatuh ke varian uji, supaya build uji
 * tidak pernah menimpa aplikasi harian beserta datanya.
 *
 * @param variant isi env `APP_VARIANT`.
 * @returns konfigurasi Expo lengkap.
 */
export function createConfig(variant: string | undefined): ExpoConfig {
  const isProduction = variant === PRODUCTION_VARIANT

  return {
    name: isProduction ? APP_DISPLAY_NAME : `${APP_DISPLAY_NAME} Dev`,
    slug: 'kefintrack',
    version: '1.0.0',
    orientation: 'portrait',
    // Mode gelap belum dirancang (DESIGN 2.1), jadi dialog dan isian bawaan HP juga dipaksa terang.
    // Di Android baru berlaku bila `expo-system-ui` terpasang dan folder native dibuat ulang.
    userInterfaceStyle: 'light',
    // Skema dibedakan agar tautan tidak masuk ke aplikasi yang salah bila keduanya terpasang.
    scheme: isProduction ? 'kefintrack' : 'kefintrack-dev',
    platforms: ['android'],
    android: {
      package: isProduction ? APPLICATION_ID : `${APPLICATION_ID}.dev`,
      // Data keuangan tidak boleh tersalin otomatis ke cadangan Google (ARCHITECTURE bagian 5).
      allowBackup: false,
      predictiveBackGestureEnabled: false,
      versionCode: VERSION_CODE,
      blockedPermissions: isProduction ? UNUSED_PRODUCTION_PERMISSIONS : [],
    },
    plugins: [
      'expo-router',
      // Melarang cadangan awan dan salinan saat pindah HP di Android 12+ (SECURITY S-03).
      './plugins/with-data-extraction-rules',
      // Isi layar tidak boleh terlihat di daftar aplikasi terakhir (F-03.2).
      './plugins/with-hidden-recents-preview',
      ['expo-font', { fonts: FONT_FILES }],
      ['expo-camera', CAMERA_PLUGIN_OPTIONS],
      // Tanpa opsi ini plugin mengisi `dataExtractionRules` sendiri dan bertabrakan dengan S-03.
      ['expo-secure-store', { configureAndroidBackup: false }],
      // Skema bawaan `exp+kefintrack` sama di kedua varian, jadi hanya varian uji yang memakainya.
      ['expo-dev-client', { addGeneratedScheme: !isProduction }],
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
  }
}

export default createConfig(process.env.APP_VARIANT)
