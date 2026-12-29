/**
 * Config plugin Expo: melarang Android 12+ menyalin data aplikasi, baik ke cadangan
 * awan maupun saat pindah HP (SECURITY S-03). `allowBackup=false` saja tidak cukup,
 * karena sebagian pabrikan tetap menyalin data lewat transfer antar-perangkat.
 */
const fs = require('node:fs')
const path = require('node:path')

const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins')

const RULES_NAME = 'data_extraction_rules'
const RULES_REFERENCE = `@xml/${RULES_NAME}`
const TRANSFER_MODES = ['cloud-backup', 'device-transfer']
// Semua domain yang dikenal Android. Database expo-sqlite ada di `files/SQLite/`
// (domain `file`), jadi mengecualikan `database` saja tidak cukup.
const DOMAINS = [
  'root',
  'file',
  'database',
  'sharedpref',
  'external',
  'device_root',
  'device_file',
  'device_database',
  'device_sharedpref',
]

/**
 * Menyusun isi `res/xml/data_extraction_rules.xml`.
 *
 * Kedua bagian harus ditulis: menurut dokumentasi Android, bagian yang tidak ada
 * berarti semua data boleh disalin lewat jalur itu.
 *
 * @returns {string} XML yang mengecualikan semua domain di kedua jalur.
 */
function buildRulesXml() {
  const excludes = DOMAINS.map((domain) => `    <exclude domain="${domain}" path="." />`)
  const sections = TRANSFER_MODES.map((mode) =>
    [`  <${mode}>`, ...excludes, `  </${mode}>`].join('\n'),
  )

  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<data-extraction-rules>',
    ...sections,
    '</data-extraction-rules>',
    '',
  ].join('\n')
}

/**
 * Menunjuk aturan dari elemen `<application>`.
 *
 * @template T
 * @param {T} manifest manifest hasil parse dari Expo; diubah di tempat.
 * @returns {T} manifest yang sama.
 * @throws bila sudah menunjuk aturan lain, supaya larangan ini tidak diam-diam tertimpa
 *   (misalnya oleh plugin `expo-secure-store`).
 */
function setRulesAttribute(manifest) {
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest)
  const current = application.$['android:dataExtractionRules']

  if (current && current !== RULES_REFERENCE) {
    throw new Error(`dataExtractionRules sudah diisi "${current}" oleh plugin lain (S-03).`)
  }
  application.$['android:dataExtractionRules'] = RULES_REFERENCE

  return manifest
}

/**
 * Menulis file aturan ke folder native.
 *
 * @param {string} androidDir folder `android/`.
 */
function writeRulesFile(androidDir) {
  const xmlDir = path.join(androidDir, 'app/src/main/res/xml')

  fs.mkdirSync(xmlDir, { recursive: true })
  fs.writeFileSync(path.join(xmlDir, `${RULES_NAME}.xml`), buildRulesXml())
}

/**
 * Plugin yang dipasang di `app.config.ts`, berjalan saat `expo prebuild`.
 *
 * @param {object} config konfigurasi Expo.
 * @returns {object} konfigurasi dengan dua langkah prebuild tambahan.
 */
function withDataExtractionRules(config) {
  const configWithAttribute = withAndroidManifest(config, (manifestConfig) => {
    setRulesAttribute(manifestConfig.modResults)
    return manifestConfig
  })

  return withDangerousMod(configWithAttribute, [
    'android',
    (modConfig) => {
      writeRulesFile(modConfig.modRequest.platformProjectRoot)
      return modConfig
    },
  ])
}

module.exports = withDataExtractionRules
module.exports.buildRulesXml = buildRulesXml
module.exports.setRulesAttribute = setRulesAttribute
module.exports.writeRulesFile = writeRulesFile
