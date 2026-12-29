/**
 * Test perilaku `tools/build-apk.js`. Program luar (prebuild, Gradle, apksigner,
 * aapt) diganti fungsi tiruan, dan semua file ada di folder sementara, supaya
 * `android/` dan `dist/` asli tidak tersentuh.
 *
 * @jest-environment node
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { main } from '../../tools/build-apk'

const EXTENSION = process.platform === 'win32' ? '.exe' : ''
const BADGING = "package: name='id.kefintrack.app' versionCode='7' versionName='1.0.0'"
const MANIFEST_TREE = [
  '  E: manifest (line=2)',
  '    E: application (line=46)',
  '      A: android:allowBackup(0x01010280)=(type 0x12)0x0',
  '      A: android:dataExtractionRules(0x0101063e)=@0x7f130000',
  '      E: activity (line=72)',
  '        E: data (line=91)',
  '          A: android:scheme(0x01010027)="kefintrack" (Raw: "kefintrack")',
].join('\n')
const OWN_CERTIFICATE = 'Signer #1 certificate DN: CN=Pemilik\n'

let sandbox: string
let root: string

/**
 * Membuat file beserta folder induknya.
 *
 * @param {string} file path file.
 * @returns {string} path yang sama.
 */
function createFile(file: string) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, 'isi')
  return file
}

/**
 * Membuat penjalan tiruan yang meniru efek file dari tiap program.
 *
 * @param {{certificate?: string, failAt?: string}} [options] sertifikat yang
 *   dilaporkan, dan argumen yang membuat program "gagal".
 * @returns {jest.Mock} pengganti `execFileSync`.
 */
function createExecute({ certificate = OWN_CERTIFICATE, failAt = '' } = {}) {
  return jest.fn((_program: string, args: string[], _options: { env?: NodeJS.ProcessEnv }) => {
    if (failAt && args.includes(failAt)) throw new Error(`gagal di ${failAt}`)
    if (args.includes('prebuild')) createFile(path.join(root, 'android', 'gradlew'))
    if (args.includes('sign')) createFile(args[args.indexOf('--out') + 1])
    if (args.includes('verify')) return certificate
    if (args.includes('badging')) return BADGING
    if (args.includes('xmltree')) return MANIFEST_TREE
    return ''
  })
}

/**
 * Menyusun konteks uji yang lengkap dan sah.
 *
 * @param {object} [overrides] bagian yang diganti; `env` digabung.
 * @returns {object} konteks untuk `main`.
 */
function createContext({
  env = {},
  ...overrides
}: { env?: Record<string, string>; [key: string]: unknown } = {}) {
  return {
    execute: createExecute(),
    env: {
      NODE_ENV: 'test' as const,
      KEFINTRACK_KEYSTORE: path.join(sandbox, 'kunci.jks'),
      ANDROID_HOME: path.join(sandbox, 'sdk'),
      JAVA_HOME: path.join(sandbox, 'jdk'),
      ...env,
    },
    root,
    isInteractive: true,
    say: jest.fn(),
    ...overrides,
  }
}

/** @returns {string[]} isi folder dist/ uji. */
const listOutput = () =>
  fs.existsSync(path.join(root, 'dist')) ? fs.readdirSync(path.join(root, 'dist')) : []

/** @returns {boolean} apakah folder android/ uji masih ada. */
const hasAndroidDir = () => fs.existsSync(path.join(root, 'android'))

/**
 * @param {{say: jest.Mock}} context konteks uji.
 * @returns {string} semua teks yang ditampilkan.
 */
const readMessages = (context: { say: jest.Mock }) => context.say.mock.calls.flat().join('\n')

beforeEach(() => {
  sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'kefintrack-apk-'))
  root = path.join(sandbox, 'repo')
  fs.mkdirSync(root)
  createFile(path.join(sandbox, 'kunci.jks'))
  createFile(path.join(sandbox, 'jdk', 'bin', `java${EXTENSION}`))
  createFile(path.join(sandbox, 'sdk', 'build-tools', '36.0.0', `aapt${EXTENSION}`))
  createFile(path.join(sandbox, 'sdk', 'build-tools', '36.0.0', 'lib', 'apksigner.jar'))
})

afterEach(() => {
  jest.restoreAllMocks()
  fs.rmSync(sandbox, { recursive: true, force: true })
})

describe('prasyarat', () => {
  it.each([
    ['kosong', () => '', 'belum diisi'],
    ['tidak ada', () => path.join(sandbox, 'hilang.jks'), 'tidak ditemukan'],
    ['berupa folder', () => sandbox, 'tidak ditemukan'],
    ['di dalam repo', () => createFile(path.join(root, 'kunci.jks')), 'di dalam repo'],
  ])('menolak keystore yang %s tanpa menjalankan apa pun', (_label, keystore, message) => {
    const context = createContext({ env: { KEFINTRACK_KEYSTORE: keystore() } })

    expect(() => main(context)).toThrow(message)
    expect(context.execute).not.toHaveBeenCalled()
  })

  it('menolak keluaran yang bukan terminal sebelum build', () => {
    const context = createContext({ isInteractive: false })

    expect(() => main(context)).toThrow('tanpa pipa')
    expect(context.execute).not.toHaveBeenCalled()
  })

  it('menghapus APK sisa run sebelumnya walau prasyarat gagal', () => {
    createFile(path.join(root, 'dist', 'belum-diperiksa.apk'))

    expect(() => main(createContext({ env: { KEFINTRACK_KEYSTORE: '' } }))).toThrow()
    expect(listOutput()).toEqual([])
  })
})

describe('terminal', () => {
  it.each(['stdin', 'stdout', 'stderr'])('menolak %s yang dialihkan', (redirected) => {
    const originals = (['stdin', 'stdout', 'stderr'] as const).map((name) => ({
      name,
      descriptor: Object.getOwnPropertyDescriptor(process[name], 'isTTY'),
    }))
    originals.forEach(({ name }) => {
      Object.defineProperty(process[name], 'isTTY', {
        configurable: true,
        value: name !== redirected,
      })
    })
    const previousEnv = process.env
    process.env = createContext().env as unknown as NodeJS.ProcessEnv
    // `main()` menghapus sisa APK di repo asli sebelum memeriksa apa pun.
    jest.spyOn(fs, 'rmSync').mockImplementation(() => {})

    try {
      // Konteks asli dipakai; berhenti di pemeriksaan terminal, sebelum program apa pun.
      expect(() => main()).toThrow('tanpa pipa')
    } finally {
      process.env = previousEnv
      originals.forEach(({ name, descriptor }) => {
        if (descriptor) Object.defineProperty(process[name], 'isTTY', descriptor)
        else Reflect.deleteProperty(process[name], 'isTTY')
      })
    }
  })
})

describe('build', () => {
  it('menghasilkan APK bernomor versi lalu menghapus android/', () => {
    const context = createContext()

    main(context)

    expect(listOutput()).toEqual(['kefintrack-1.0.0-7.apk'])
    expect(hasAndroidDir()).toBe(false)
    expect(readMessages(context)).toContain('APK lolos pemeriksaan')
  })

  it('memasang APP_VARIANT production untuk prebuild, Gradle, dan tanda tangan', () => {
    const context = createContext({ env: { APP_VARIANT: 'dev' } })

    main(context)

    const inherited = context.execute.mock.calls.filter(([, , options]) => options.env)
    expect(inherited).toHaveLength(3)
    inherited.forEach(([, , options]) => {
      expect(options.env?.APP_VARIANT).toBe('production')
    })
  })

  it('tidak pernah meneruskan kata sandi lewat argumen', () => {
    const context = createContext({ env: { KEFINTRACK_KEY_ALIAS: 'alias-uji' } })

    main(context)

    const args = context.execute.mock.calls.flatMap(([, commandArgs]) => commandArgs)
    expect(args.filter((arg) => /pass|^env:|^file:|^stdin$/i.test(arg))).toEqual([])
    expect(args).toEqual(expect.arrayContaining(['--ks-key-alias', 'alias-uji']))
  })

  it.each([
    ['prebuild', 'prebuild'],
    ['Gradle', ':app:assembleRelease'],
    ['tanda tangan', 'sign'],
    ['pemeriksaan', 'badging'],
  ])('tidak menyisakan APK atau android/ bila %s gagal', (_label, failAt) => {
    createFile(path.join(root, 'android', 'sisa'))
    const context = createContext({ execute: createExecute({ failAt }) })

    expect(() => main(context)).toThrow(`gagal di ${failAt}`)
    expect(listOutput()).toEqual([])
    expect(hasAndroidDir()).toBe(false)
  })

  it('membuang APK yang ditolak pemeriksaan', () => {
    const certificate = 'Signer #1 certificate DN: CN=Android Debug, O=Android'
    const context = createContext({ execute: createExecute({ certificate }) })

    expect(() => main(context)).toThrow('kunci debug')
    expect(listOutput()).toEqual([])
    expect(readMessages(context)).not.toContain('APK lolos pemeriksaan')
  })

  it('memperingatkan bila android/ production gagal dihapus, tanpa menutupi error asli', () => {
    const removeFile = fs.rmSync
    jest.spyOn(fs, 'rmSync').mockImplementation((target, options) => {
      if (target === path.join(root, 'android')) throw new Error('EBUSY')
      removeFile(target, options)
    })
    const context = createContext({ execute: createExecute({ failAt: 'sign' }) })

    expect(() => main(context)).toThrow('gagal di sign')
    expect(readMessages(context)).toContain('android/ sekarang varian production')
    expect(readMessages(context)).toContain('prebuild --clean')
  })
})
