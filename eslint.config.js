/**
 * Konfigurasi ESLint: aturan bawaan Expo, lalu aturan proyek (CODING-STANDARD),
 * lalu pematian aturan gaya yang sudah diurus Prettier.
 */
const { defineConfig, globalIgnores } = require('eslint/config')
const expoConfig = require('eslint-config-expo/flat')
const prettierConfig = require('eslint-config-prettier/flat')

const SOURCE_EXTENSIONS = '*.{js,jsx,ts,tsx}'
const HEX_COLOR = '/#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\\b/'
const HEX_MESSAGE = 'Kode warna hex hanya boleh ada di src/constants/colors.js.'

const FETCH_MESSAGE = 'fetch hanya boleh dipakai di src/services/.'

// `..` dicari di posisi mana pun: `@/lib/../services` juga bisa menembus aturan lapisan.
const PARENT_IMPORT = {
  regex: '(^|/)\\.\\.(/|$)',
  message: 'Impor antar folder memakai alias "@/...", bukan "../".',
}

/**
 * Membuat larangan impor satu lapisan beserta seluruh isinya.
 *
 * @param {string[]} layers nama folder di src, misalnya 'services'.
 * @returns {object} pola untuk `no-restricted-imports`.
 */
const forbidLayers = (layers) => ({
  group: layers.flatMap((layer) => [`@/${layer}`, `@/${layer}/**`]),
  message: 'Lapisan ini dilarang di folder ini (CODING-STANDARD bagian 2).',
})

/**
 * Membuat larangan impor paket (nama persis).
 *
 * @param {string[]} names nama modul.
 * @returns {object[]} daftar `paths` untuk `no-restricted-imports`.
 */
const forbidModules = (names) =>
  names.map((name) => ({
    name,
    message: 'Modul ini dilarang di folder ini (CODING-STANDARD bagian 2).',
  }))

/**
 * Membuat blok aturan lapisan. Di flat config, blok yang belakangan mengganti
 * pilihan aturan yang sama, jadi setiap blok memuat daftar lengkapnya.
 *
 * @param {string[]} folders folder di src yang terkena aturan.
 * @param {{modules?: string[], paths?: object[], patterns?: object[], isFetchForbidden?: boolean}} rules
 *   larangan: nama modul, aturan `paths` khusus, pola, dan larangan fetch.
 * @returns {object} satu blok konfigurasi ESLint.
 */
const layerConfig = (
  folders,
  { modules = [], paths = [], patterns = [], isFetchForbidden = false },
) => ({
  files: folders.map((folder) => `src/${folder}/**/${SOURCE_EXTENSIONS}`),
  rules: {
    'no-restricted-imports': [
      'error',
      { paths: [...forbidModules(modules), ...paths], patterns: [PARENT_IMPORT, ...patterns] },
    ],
    ...(isFetchForbidden && {
      'no-restricted-globals': ['error', { name: 'fetch', message: FETCH_MESSAGE }],
      // `no-restricted-globals` tidak melihat akses lewat properti `globalThis`.
      'no-restricted-properties': [
        'error',
        { object: 'globalThis', property: 'fetch', message: FETCH_MESSAGE },
      ],
    }),
  },
})

// `drizzle-orm/expo-sqlite` sengaja tidak ikut dilarang: `useLiveQuery` boleh dipakai layar.
const DRIZZLE_EXCEPT_LIVE_QUERY = {
  regex: '^drizzle-orm/(?!expo-sqlite$)',
  message: 'Query ditulis di src/services/.',
}
const SCHEMA_IMPORT = {
  group: ['@/db/schema', '@/db/schema/**'],
  message: 'Skema database hanya dipakai src/services/ dan src/db/.',
}
// Subpath seperti `expo-sqlite/kv-store` juga membuka akses database, jadi ikut dilarang.
const EXPO_SQLITE_SUBPATH = {
  regex: '^expo-sqlite/',
  message: 'Database hanya diakses lewat src/services/ dan src/db/.',
}
// Layar hanya boleh mengambil useLiveQuery; `drizzle` dan lainnya tetap milik src/db/.
const LIVE_QUERY_ONLY = {
  name: 'drizzle-orm/expo-sqlite',
  allowImportNames: ['useLiveQuery'],
  message: 'Dari modul ini hanya useLiveQuery yang boleh diimpor di folder ini.',
}
const UI_MODULES = ['drizzle-orm', 'expo-sqlite']
const PURE_LAYER_RULES = {
  modules: ['react', 'drizzle-orm', 'expo-sqlite'],
  patterns: [
    forbidLayers(['app', 'features', 'components', 'services', 'db']),
    { regex: '^drizzle-orm/', message: 'Folder ini harus bebas dari database.' },
    EXPO_SQLITE_SUBPATH,
  ],
  isFetchForbidden: true,
}

module.exports = defineConfig([
  globalIgnores([
    'docs/',
    'scripts/',
    '.claude/',
    '.githooks/',
    '.github/',
    'referensi_modern_uiux/',
    'drizzle/',
    'android/',
    '.expo/',
    'dist/',
    'coverage/',
    'expo-env.d.ts',
  ]),
  expoConfig,
  {
    // Komentar konfigurasi ESLint di dalam file diabaikan (dan dilaporkan), supaya aturan tidak
    // bisa dimatikan diam-diam. Pengecualian yang sah ditulis di sini agar terlihat saat tinjauan.
    linterOptions: { noInlineConfig: true },
    rules: {
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'no-empty': 'error',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
  {
    // Plugin @typescript-eslint hanya didaftarkan Expo untuk file TypeScript.
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': 'error',
    },
  },
  layerConfig(['**'], {}),
  layerConfig(['app', 'features'], {
    modules: UI_MODULES,
    paths: [LIVE_QUERY_ONLY],
    patterns: [DRIZZLE_EXCEPT_LIVE_QUERY, EXPO_SQLITE_SUBPATH, SCHEMA_IMPORT],
    isFetchForbidden: true,
  }),
  layerConfig(['components'], {
    modules: [...UI_MODULES, 'drizzle-orm/expo-sqlite'],
    patterns: [
      DRIZZLE_EXCEPT_LIVE_QUERY,
      EXPO_SQLITE_SUBPATH,
      forbidLayers(['app', 'services', 'features', 'db']),
    ],
    isFetchForbidden: true,
  }),
  layerConfig(['services'], {
    modules: ['react'],
    patterns: [forbidLayers(['app', 'features', 'components'])],
  }),
  layerConfig(['db'], {
    modules: ['react'],
    patterns: [forbidLayers(['app', 'features', 'components', 'services'])],
  }),
  layerConfig(['lib', 'constants'], PURE_LAYER_RULES),
  {
    files: [`src/**/${SOURCE_EXTENSIONS}`],
    ignores: ['src/constants/colors.js'],
    rules: {
      'no-restricted-syntax': [
        'error',
        { selector: `Literal[value=${HEX_COLOR}]`, message: HEX_MESSAGE },
        { selector: `TemplateElement[value.raw=${HEX_COLOR}]`, message: HEX_MESSAGE },
      ],
    },
  },
  prettierConfig,
])
