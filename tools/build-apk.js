/**
 * `npm run apk`: membuat APK harian bertanda tangan kunci Bos, lalu memeriksanya.
 *
 * Env: `KEFINTRACK_KEYSTORE` (wajib, path keystore di luar repo), `ANDROID_HOME`,
 * `JAVA_HOME`. Kata sandi hanya diketik saat `apksigner` bertanya: tidak dibaca,
 * disimpan, atau diteruskan oleh script ini.
 *
 * Efek samping: menghapus dan membuat ulang `android/` sebagai varian production,
 * lalu menulis APK ke `dist/`.
 */
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

const { findManifestProblems, findSignerProblem, isInsideFolder } = require('./apk-checks')

const ROOT = path.dirname(require.resolve('../package.json'))
const ANDROID_DIR = path.join(ROOT, 'android')
const UNSIGNED_APK = path.join(ANDROID_DIR, 'app/build/outputs/apk/release/app-release.apk')
const OUTPUT_DIR = path.join(ROOT, 'dist')
const IS_WINDOWS = process.platform === 'win32'
// Menimpa apa pun isi terminal, supaya APK harian tidak pernah beridentitas dev.
const BUILD_ENV = {
  ...process.env,
  APP_VARIANT: 'production',
  NODE_ENV: 'production',
  EXPO_NO_GIT_STATUS: '1',
}

/**
 * Menampilkan satu baris kemajuan.
 *
 * @param {string} message teks.
 */
function say(message) {
  process.stdout.write(`${message}\n`)
}

/**
 * Menjalankan program dengan keluaran dan masukan langsung ke terminal.
 *
 * @param {string} program path program.
 * @param {string[]} args argumen.
 * @param {string} [cwd] folder kerja.
 * @throws bila program keluar dengan kode bukan nol.
 */
function run(program, args, cwd = ROOT) {
  execFileSync(program, args, { cwd, env: BUILD_ENV, stdio: 'inherit' })
}

/**
 * Menjalankan program dan mengambil keluarannya.
 *
 * @param {string} program path program.
 * @param {string[]} args argumen.
 * @returns {string} keluaran standar.
 */
function read(program, args) {
  return execFileSync(program, args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 })
}

/**
 * Menjalankan Gradle wrapper. File `.bat` di Windows hanya bisa lewat `cmd.exe`.
 *
 * @param {string[]} args argumen tetap (bukan masukan pengguna).
 */
function runGradle(args) {
  if (IS_WINDOWS) run('cmd.exe', ['/d', '/c', 'gradlew.bat', ...args], ANDROID_DIR)
  else run('./gradlew', args, ANDROID_DIR)
}

/**
 * Mengambil path keystore dari env dan menolak yang tidak aman.
 *
 * @returns {string} path keystore.
 * @throws bila env kosong, file tidak ada, atau file berada di dalam repo.
 */
function findKeystore() {
  const keystore = process.env.KEFINTRACK_KEYSTORE

  if (!keystore) {
    throw new Error('KEFINTRACK_KEYSTORE belum diisi. Lihat docs/DEPLOY.md bagian "Keystore".')
  }
  if (!fs.existsSync(keystore) || !fs.statSync(keystore).isFile()) {
    throw new Error(`Keystore tidak ditemukan: ${keystore}`)
  }
  if (isInsideFolder(fs.realpathSync(keystore), fs.realpathSync(ROOT))) {
    throw new Error('Keystore berada di dalam repo. Pindahkan ke luar folder proyek.')
  }

  return path.resolve(keystore)
}

/**
 * Mencari alat Android SDK (versi build-tools terbaru) dan Java.
 *
 * `apksigner.jar` dipanggil langsung lewat Java, supaya path keystore berspasi
 * tidak rusak oleh `apksigner.bat`.
 *
 * @returns {{java: string, aapt: string, apksignerJar: string}} path alat.
 * @throws bila env atau alat tidak ada.
 */
function findTools() {
  const ANDROID_HOME = process.env.ANDROID_HOME
  const JAVA_HOME = process.env.JAVA_HOME
  if (!ANDROID_HOME || !JAVA_HOME) throw new Error('ANDROID_HOME dan JAVA_HOME wajib diisi.')

  const buildToolsDir = path.join(ANDROID_HOME, 'build-tools')
  const versions = fs.readdirSync(buildToolsDir)
  const latest = versions.sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1)
  const extension = IS_WINDOWS ? '.exe' : ''
  const tools = {
    java: path.join(JAVA_HOME, 'bin', `java${extension}`),
    aapt: path.join(buildToolsDir, String(latest), `aapt${extension}`),
    apksignerJar: path.join(buildToolsDir, String(latest), 'lib', 'apksigner.jar'),
  }
  const missing = Object.values(tools).find((tool) => !fs.existsSync(tool))
  if (missing) throw new Error(`Alat tidak ditemukan: ${missing}`)

  return tools
}

/** Membuat ulang `android/` varian production lalu membangun APK release. */
function buildReleaseApk() {
  // Gradle yang masih hidup mengunci file di Windows, sehingga `--clean` gagal.
  if (fs.existsSync(path.join(ANDROID_DIR, 'gradlew'))) runGradle(['--stop'])
  run(process.execPath, [require.resolve('expo/bin/cli'), 'prebuild', '--clean', '-p', 'android'])
  runGradle(['--no-daemon', ':app:assembleRelease'])
}

/**
 * Menandatangani APK. `apksigner` sendiri yang meminta kata sandi.
 *
 * @param {ReturnType<typeof findTools>} tools path alat.
 * @param {{keystore: string, output: string}} files keystore dan APK tujuan.
 */
function signApk(tools, { keystore, output }) {
  const alias = process.env.KEFINTRACK_KEY_ALIAS
  const aliasArgs = alias ? ['--ks-key-alias', alias] : []

  run(tools.java, [
    ...['-jar', tools.apksignerJar, 'sign', '--ks', keystore, ...aliasArgs],
    ...['--v4-signing-enabled', 'false', '--out', output, UNSIGNED_APK],
  ])
}

/**
 * Memeriksa sertifikat, izin, dan manifest APK yang sudah ditandatangani.
 *
 * @param {ReturnType<typeof findTools>} tools path alat.
 * @param {string} apk path APK.
 * @returns {string} badging dan sertifikat untuk dicatat.
 * @throws bila ada masalah.
 */
function verifyApk(tools, apk) {
  const certificates = read(tools.java, [
    ...['-jar', tools.apksignerJar, 'verify', '--print-certs', apk],
  ])
  const badging = read(tools.aapt, ['dump', 'badging', apk])
  const manifestTree = read(tools.aapt, ['dump', 'xmltree', apk, 'AndroidManifest.xml'])
  const signerProblem = findSignerProblem(certificates)
  const problems = findManifestProblems({ badging, manifestTree })
  if (signerProblem) problems.unshift(signerProblem)

  if (problems.length > 0) {
    throw new Error(`APK ditolak:\n- ${problems.join('\n- ')}`)
  }

  const permissions = read(tools.aapt, ['dump', 'permissions', apk])
  return `${badging.split(/\r?\n/)[0]}\n${certificates}${permissions}`
}

/** Urutan penuh: cek prasyarat dulu (build lama), bangun, tanda tangani, periksa. */
function main() {
  const keystore = findKeystore()
  const tools = findTools()
  if (!process.stdin.isTTY) {
    throw new Error('Jalankan di PowerShell atau Command Prompt: kata sandi harus diketik.')
  }

  buildReleaseApk()

  fs.mkdirSync(OUTPUT_DIR, { recursive: true })
  const unverified = path.join(OUTPUT_DIR, 'belum-diperiksa.apk')
  try {
    say('\nMenandatangani. Ketik kata sandi keystore saat diminta.')
    signApk(tools, { keystore, output: unverified })
    const report = verifyApk(tools, unverified)
    const [, versionCode, versionName] = report.match(/versionCode='(\d+)' versionName='([^']+)'/)
    const apk = path.join(OUTPUT_DIR, `kefintrack-${versionName}-${versionCode}.apk`)
    fs.renameSync(unverified, apk)

    say(`\n${report}`)
    say(`APK lolos pemeriksaan: ${apk}`)
    say('Folder android/ sekarang varian production. Sebelum kembali ke dev:')
    say('  npx expo prebuild --clean --platform android')
  } finally {
    // APK yang gagal diperiksa tidak boleh tertinggal dan terpasang tanpa sengaja.
    fs.rmSync(unverified, { force: true })
  }
}

try {
  main()
} catch (error) {
  console.error(`\nGAGAL: ${error.message}`)
  process.exitCode = 1
}
