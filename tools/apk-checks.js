/**
 * Pemeriksaan APK harian sebagai fungsi murni (SECURITY S-01 sampai S-03).
 * Masukannya teks keluaran `aapt` dan `apksigner`, supaya bisa dites tanpa APK.
 */
const path = require('node:path')

const APPLICATION_ID = 'id.kefintrack.app'
const APP_SCHEME = 'kefintrack'
const FORBIDDEN_PERMISSIONS = [
  'android.permission.SYSTEM_ALERT_WINDOW',
  'android.permission.READ_EXTERNAL_STORAGE',
  'android.permission.WRITE_EXTERNAL_STORAGE',
  // Kamera hanya untuk memotret nota, jadi mikrofon tidak boleh ikut.
  'android.permission.RECORD_AUDIO',
]
const DEBUG_CERTIFICATE_NAME = /CN=Android Debug\b/
const SIGNER_NAME = /certificate DN: .+/
// Di APK nilainya berupa referensi resource, misalnya `=@0x7f130000`.
const DATA_EXTRACTION_RULES = /android:dataExtractionRules\([^)]*\)=@0x[0-9a-f]+/

/**
 * Membaca nilai atribut boolean manifest dari keluaran `aapt dump xmltree`.
 *
 * @param {string} manifestTree keluaran xmltree.
 * @param {string} attribute nama atribut tanpa awalan `android:`.
 * @returns {boolean | null} nilainya, atau null bila atribut tidak ada.
 */
function readBooleanAttribute(manifestTree, attribute) {
  const pattern = new RegExp(`android:${attribute}\\([^)]*\\)=\\(type 0x12\\)(0x[0-9a-f]+)`)
  const match = manifestTree.match(pattern)

  return match ? match[1] !== '0x0' : null
}

/**
 * Mengambil skema tautan yang diterima aplikasi.
 *
 * Isi `<queries>` dilewati karena itu daftar aplikasi lain yang ingin dilihat
 * (misalnya `https`), bukan tautan yang dibuka Kefintrack.
 *
 * @param {string} manifestTree keluaran `aapt dump xmltree`.
 * @returns {string[]} skema unik.
 */
function findDeepLinkSchemes(manifestTree) {
  const schemes = new Set()
  let queriesIndent = null

  for (const line of manifestTree.split(/\r?\n/)) {
    const indent = line.search(/\S/)
    if (queriesIndent !== null && indent <= queriesIndent) queriesIndent = null
    if (line.trim().startsWith('E: queries')) queriesIndent = indent
    if (queriesIndent !== null) continue

    const match = line.match(/android:scheme\([^)]*\)="([^"]*)"/)
    if (match) schemes.add(match[1])
  }

  return [...schemes]
}

/**
 * Mencari hal yang membuat APK tidak boleh dipasang sebagai aplikasi harian.
 *
 * @param {{badging: string, manifestTree: string}} apk keluaran `aapt dump badging`
 *   dan `aapt dump xmltree <apk> AndroidManifest.xml`.
 * @returns {string[]} daftar masalah; kosong berarti lolos.
 */
function findManifestProblems({ badging, manifestTree }) {
  const problems = []
  const packageName = badging.match(/^package: name='([^']+)'/m)?.[1]
  const schemes = findDeepLinkSchemes(manifestTree)

  if (packageName !== APPLICATION_ID) {
    problems.push(`package "${packageName}", seharusnya "${APPLICATION_ID}"`)
  }
  for (const permission of FORBIDDEN_PERMISSIONS) {
    if (badging.includes(`name='${permission}'`)) problems.push(`izin terlarang ${permission}`)
  }
  if (readBooleanAttribute(manifestTree, 'debuggable') === true) {
    problems.push('APK debuggable')
  }
  if (readBooleanAttribute(manifestTree, 'usesCleartextTraffic') === true) {
    problems.push('usesCleartextTraffic menyala')
  }
  // Atribut yang hilang berarti cadangan menyala, jadi hanya `false` yang lolos.
  if (readBooleanAttribute(manifestTree, 'allowBackup') !== false) {
    problems.push('allowBackup bukan false')
  }
  if (!DATA_EXTRACTION_RULES.test(manifestTree)) {
    problems.push('dataExtractionRules tidak ada')
  }
  if (schemes.length !== 1 || schemes[0] !== APP_SCHEME) {
    problems.push(`skema tautan [${schemes.join(', ')}], seharusnya hanya "${APP_SCHEME}"`)
  }

  return problems
}

/**
 * Memeriksa sertifikat penanda tangan.
 *
 * @param {string} certificates keluaran `apksigner verify --print-certs`.
 * @returns {string | null} penjelasan masalah, atau null bila lolos.
 */
function findSignerProblem(certificates) {
  if (!SIGNER_NAME.test(certificates)) return 'sertifikat penanda tangan tidak terbaca'
  if (DEBUG_CERTIFICATE_NAME.test(certificates)) return 'APK bertanda tangan kunci debug'

  return null
}

/**
 * Menentukan apakah sebuah file berada di dalam folder.
 *
 * @param {string} file path file.
 * @param {string} folder path folder.
 * @returns {boolean} true bila file ada di dalam folder atau subfoldernya.
 */
function isInsideFolder(file, folder) {
  const relative = path.relative(folder, file)
  const isOutside = relative === '..' || relative.startsWith(`..${path.sep}`)

  return !isOutside && !path.isAbsolute(relative)
}

module.exports = {
  findDeepLinkSchemes,
  findManifestProblems,
  findSignerProblem,
  isInsideFolder,
}
