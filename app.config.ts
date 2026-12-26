/**
 * Konfigurasi aplikasi Expo: nama, orientasi, skema tautan, dan plugin.
 * Varian applicationId (ARCHITECTURE bagian 8) ditambahkan di task 1.
 */
import type { ExpoConfig } from 'expo/config'

const config: ExpoConfig = {
  name: 'Kefintrack',
  slug: 'kefintrack',
  version: '1.0.0',
  orientation: 'portrait',
  scheme: 'kefintrack',
  platforms: ['android'],
  android: {
    predictiveBackGestureEnabled: false,
  },
  plugins: ['expo-router'],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
}

export default config
