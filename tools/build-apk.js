/**
 * `npm run apk`: membuat APK harian bertanda tangan kunci Bos, lalu memeriksanya.
 *
 * Env: `KEFINTRACK_KEYSTORE` (wajib, path keystore di luar repo), `ANDROID_HOME`,
 * `JAVA_HOME`. Kata sandi hanya diketik saat `apksigner` bertanya: tidak dibaca,
 * disimpan, atau diteruskan oleh script ini.
 *
 * Efek samping: membuat ulang `android/` sebagai varian production, menulis APK ke
 * `dist/`, lalu menghapus `android/` lagi.
 */
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

const { findManifestProblems, findSignerProblem, isInsideFolder } = require('./apk-checks')

const IS_WINDOWS = process.platform === 'win32'
// Keluaran `aapt dump xmltree` bisa melewati batas bawaan Node (1 MiB). Tanpa ruang
// lebih, pemeriksaan gagal justru sesudah build yang lama.
const MAX_TOOL_OUTPUT_BYTES = 32 * 1024 * 1024
const DEV_PREBUILD_COMMAND = 'npx expo prebuild --clean --platform android'

/**
 * @typedef {object} BuildContext
 * @property {Function} execute penjalan program bertanda tangan `execFileSync`; test menirunya.
 * @property {NodeJS.ProcessEnv} env variabel environment asal.
 * @property {string} root folder proyek.
 * @property {boolean} isInteractive masukan dan keluaran semuanya terminal.
 * @property {(message: string) => void} say penampil kemajuan.
 */

/**
 * Menyusun konteks dari proses yang sedang berjalan.
 *
 * @returns {BuildContext} konteks untuk `npm run apk`.
 */
function createContext() {
  return {
    execute: execFileSync,
    env: process.env,
    root: path.dirname(require.resolve('../package.json')),
    // Bila salah satu dialihkan (mis. ke Tee-Object), Java kehilangan console dan
    // kata sandi bisa tampil saat diketik.
    isInteractive: [process.stdin, process.stdout, process.stderr].every((stream) => stream.isTTY),
    say: (message) => process.stdout.write(`${message}\n`),
  }
}

/**
 * Menyusun env anak proses. Menimpa apa pun isi terminal, supaya APK harian tidak
 * pernah beridentitas dev.
 *
 * @param {NodeJS.ProcessEnv} env env asal.
 * @returns {NodeJS.ProcessEnv} env untuk build production.
 */
function toBuildEnv(env) {
  return { ...env, APP_VARIANT: 'production', NODE_ENV: 'production', EXPO_NO_GIT_STATUS: '1' }
}

/**
 * Menjalankan program dengan keluaran dan masukan langsung ke terminal.
 *
 * @param {BuildContext} context konteks.
 * @param {{program: string, args: string[], cwd?: string}} command path program,
 *   argumen, dan folder kerja.
 * @throws bila program keluar dengan kode bukan nol.
 */
function run(context, { program, args, cwd = context.root }) {
  context.execute(program, args, { cwd, env: toBuildEnv(context.env), stdio: 'inherit' })
}

/**
 * Menjalankan program dan mengambil keluarannya.
 *
 * @param {BuildContext} context konteks.
 * @param {string} program path program.
 * @param {string[]} args argumen.
 * @returns {string} keluaran standar.
 */
function read(context, program, args) {
  return context.execute(program, args, { encoding: 'utf8', maxBuffer: MAX_TOOL_OUTPUT_BYTES })
}

/**
 * Menjalankan Gradle wrapper. File `.bat` di Windows hanya bisa lewat `cmd.exe`.
 *
 * @param {BuildContext} context konteks.
 * @param {string[]} args argumen tetap (bukan masukan pengguna).
 */
function runGradle(context, args) {
  const androidDir = path.join(context.root, 'android')
  const command = IS_WINDOWS
    ? { program: 'cmd.exe', args: ['/d', '/c', 'gradlew.bat', ...args] }
    : { program: './gradlew', args }
  run(context, { ...command, cwd: androidDir })
}

/**
 * Mengambil path keystore dari env dan menolak yang tidak aman.
 *
 * @param {BuildContext} context konteks.
 * @returns {string} path keystore.
 * @throws bila env kosong, file tidak ada, atau file berada di dalam repo.
 */
function findKeystore({ env, root }) {
  const keystore = env.KEFINTRACK_KEYSTORE

  if (!keystore) {
    throw new Error('KEFINTRACK_KEYSTORE belum diisi. Lihat docs/DEPLOY.md bagian "Keystore".')
  }
  if (!fs.existsSync(keystore) || !fs.statSync(keystore).isFile()) {
    throw new Error(`Keystore tidak ditemukan: ${keystore}`)
  }
  if (isInsideFolder(fs.realpathSync(keystore), fs.realpathSync(root))) {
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
 * @param {BuildContext} context konteks.
 * @returns {{java: string, aapt: string, apksignerJar: string}} path alat.
 * @throws bila env atau alat tidak ada.
 */
function findTools({ env }) {
  const { ANDROID_HOME, JAVA_HOME } = env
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

/**
 * Membuat ulang `android/` varian production lalu membangun APK release.
 *
 * @param {BuildContext} context konteks.
 */
function buildReleaseApk(context) {
  // Gradle yang masih hidup mengunci file di Windows, sehingga `--clean` gagal.
  if (fs.existsSync(path.join(context.root, 'android', 'gradlew'))) {
    runGradle(context, ['--stop'])
  }
  const expoCli = require.resolve('expo/bin/cli')
  run(context, {
    program: process.execPath,
    args: [expoCli, 'prebuild', '--clean', '-p', 'android'],
  })
  runGradle(context, ['--no-daemon', ':app:assembleRelease'])
}

/**
 * Menandatangani APK. `apksigner` sendiri yang meminta kata sandi.
 *
 * @param {BuildContext} context konteks.
 * @param {ReturnType<typeof findTools>} tools path alat.
 * @param {{keystore: string, output: string}} files keystore dan APK tujuan.
 */
function signApk(context, tools, { keystore, output }) {
  const alias = context.env.KEFINTRACK_KEY_ALIAS
  const aliasArgs = alias ? ['--ks-key-alias', alias] : []
  const unsignedApk = path.join(
    context.root,
    'android/app/build/outputs/apk/release/app-release.apk',
  )

  run(context, {
    program: tools.java,
    args: [
      ...['-jar', tools.apksignerJar, 'sign', '--ks', keystore, ...aliasArgs],
      ...['--v4-signing-enabled', 'false', '--out', output, unsignedApk],
    ],
  })
}

/**
 * Memeriksa sertifikat, izin, dan manifest APK yang sudah ditandatangani.
 *
 * @param {BuildContext} context konteks.
 * @param {ReturnType<typeof findTools>} tools path alat.
 * @param {string} apk path APK.
 * @returns {string} badging dan sertifikat untuk dicatat.
 * @throws bila ada masalah.
 */
function verifyApk(context, tools, apk) {
  const certificates = read(context, tools.java, [
    ...['-jar', tools.apksignerJar, 'verify', '--print-certs', apk],
  ])
  const badging = read(context, tools.aapt, ['dump', 'badging', apk])
  const manifestTree = read(context, tools.aapt, ['dump', 'xmltree', apk, 'AndroidManifest.xml'])
  const signerProblem = findSignerProblem(certificates)
  const problems = findManifestProblems({ badging, manifestTree })
  if (signerProblem) problems.unshift(signerProblem)

  if (problems.length > 0) {
    throw new Error(`APK ditolak:\n- ${problems.join('\n- ')}`)
  }

  const permissions = read(context, tools.aapt, ['dump', 'permissions', apk])
  return `${badging.split(/\r?\n/)[0]}\n${certificates}${permissions}`
}

/**
 * Menghapus `android/` varian production, supaya `npm run android` sesudahnya
 * membuat ulang folder dev dan tidak memasang build debug beridentitas aplikasi
 * harian. Gagal hapus hanya diperingatkan, agar error build asli tidak tertutup.
 *
 * @param {BuildContext} context konteks.
 */
function removeProductionProject({ root, say }) {
  try {
    fs.rmSync(path.join(root, 'android'), { recursive: true, force: true, maxRetries: 5 })
    say('\nFolder android/ (varian production) sudah dihapus.')
  } catch (error) {
    say(`\nPERINGATAN: android/ sekarang varian production dan gagal dihapus (${error.message}).`)
    say(`Sebelum kembali ke dev: ${DEV_PREBUILD_COMMAND}`)
  }
}

/**
 * Membangun, menandatangani, dan memeriksa. APK hanya bernama rilis bila lolos.
 *
 * @param {BuildContext} context konteks.
 * @param {{tools: ReturnType<typeof findTools>, keystore: string, unverified: string}} job
 *   alat, keystore, dan path APK sebelum lolos periksa.
 * @returns {{apk: string, report: string}} APK akhir dan ringkasan pemeriksaan.
 */
function produceApk(context, { tools, keystore, unverified }) {
  buildReleaseApk(context)
  fs.mkdirSync(path.dirname(unverified), { recursive: true })
  context.say('\nMenandatangani. Ketik kata sandi keystore saat diminta.')
  signApk(context, tools, { keystore, output: unverified })

  const report = verifyApk(context, tools, unverified)
  const [, versionCode, versionName] = report.match(/versionCode='(\d+)' versionName='([^']+)'/)
  const apk = path.join(path.dirname(unverified), `kefintrack-${versionName}-${versionCode}.apk`)
  fs.renameSync(unverified, apk)

  return { apk, report }
}

/**
 * Urutan penuh: cek prasyarat dulu (build lama), bangun, tanda tangani, periksa.
 *
 * @param {BuildContext} [context] konteks; test menyuntikkan miliknya.
 * @throws bila prasyarat, build, tanda tangan, atau pemeriksaan gagal.
 */
function main(context = createContext()) {
  const unverified = path.join(context.root, 'dist', 'belum-diperiksa.apk')
  // Sisa run yang dimatikan paksa: `finally` tidak sempat menghapusnya.
  fs.rmSync(unverified, { force: true })

  const keystore = findKeystore(context)
  const tools = findTools(context)
  if (!context.isInteractive) {
    throw new Error(
      'Jalankan langsung di PowerShell atau Command Prompt tanpa pipa atau pengalihan keluaran: kata sandi harus diketik tersembunyi.',
    )
  }

  // Ditampilkan di awal karena Ctrl+C melewati `finally`.
  context.say('android/ akan menjadi varian production. Bila proses ini dihentikan paksa,')
  context.say(`jalankan dulu sebelum kembali ke dev: ${DEV_PREBUILD_COMMAND}`)

  let result
  try {
    result = produceApk(context, { tools, keystore, unverified })
  } finally {
    // APK yang gagal diperiksa tidak boleh tertinggal dan terpasang tanpa sengaja.
    fs.rmSync(unverified, { force: true })
    removeProductionProject(context)
  }

  context.say(`\n${result.report}`)
  context.say(`APK lolos pemeriksaan: ${result.apk}`)
}

if (require.main === module) {
  try {
    main()
  } catch (error) {
    console.error(`\nGAGAL: ${error.message}`)
    process.exitCode = 1
  }
}

module.exports = { main }
