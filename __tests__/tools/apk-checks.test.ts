/** Test pemeriksaan APK harian: manifest, sertifikat, letak keystore, dan script `apk`. */
import path from 'node:path'

import packageJson from '../../package.json'
import {
  findDeepLinkSchemes,
  findManifestProblems,
  findSignerProblem,
  isInsideFolder,
} from '../../tools/apk-checks'

const GOOD_BADGING = [
  "package: name='id.kefintrack.app' versionCode='1' versionName='1.0.0'",
  "uses-permission: name='android.permission.INTERNET'",
].join('\n')

/** Menyusun cuplikan `aapt dump xmltree` berbentuk sama dengan keluaran asli. */
function manifestTree({ scheme = 'kefintrack', application = [] as string[] } = {}) {
  return [
    '  E: manifest (line=2)',
    '    E: queries (line=21)',
    '      E: intent (line=22)',
    '        E: data (line=27)',
    '          A: android:scheme(0x01010027)="https" (Raw: "https")',
    '    E: application (line=46)',
    '      A: android:allowBackup(0x01010280)=(type 0x12)0x0',
    '      A: android:dataExtractionRules(0x0101063e)=@0x7f130000',
    ...application,
    '      E: activity (line=72)',
    '        E: data (line=91)',
    `          A: android:scheme(0x01010027)="${scheme}" (Raw: "${scheme}")`,
  ].join('\r\n')
}

describe('findManifestProblems', () => {
  it('meloloskan APK harian yang benar', () => {
    expect(findManifestProblems({ badging: GOOD_BADGING, manifestTree: manifestTree() })).toEqual(
      [],
    )
  })

  it('meloloskan izin biometrik (F-03.3)', () => {
    const badging = [
      GOOD_BADGING,
      "uses-permission: name='android.permission.USE_BIOMETRIC'",
      "uses-permission: name='android.permission.USE_FINGERPRINT'",
    ].join('\n')

    expect(findManifestProblems({ badging, manifestTree: manifestTree() })).toEqual([])
  })

  it('menolak identitas varian uji', () => {
    const badging = GOOD_BADGING.replace("'id.kefintrack.app'", "'id.kefintrack.app.dev'")

    expect(findManifestProblems({ badging, manifestTree: manifestTree() })).toHaveLength(1)
  })

  it.each([
    'SYSTEM_ALERT_WINDOW',
    'READ_EXTERNAL_STORAGE',
    'WRITE_EXTERNAL_STORAGE',
    'RECORD_AUDIO',
  ])('menolak izin %s', (permission) => {
    const badging = `${GOOD_BADGING}\nuses-permission: name='android.permission.${permission}' maxSdkVersion='32'`

    expect(findManifestProblems({ badging, manifestTree: manifestTree() })).toEqual([
      `izin terlarang android.permission.${permission}`,
    ])
  })

  it.each([
    ['debuggable', 'APK debuggable'],
    ['usesCleartextTraffic', 'usesCleartextTraffic menyala'],
  ])('menolak %s yang menyala', (attribute, problem) => {
    const tree = manifestTree({
      application: [`      A: android:${attribute}(0x0101000f)=(type 0x12)0xffffffff`],
    })

    expect(findManifestProblems({ badging: GOOD_BADGING, manifestTree: tree })).toEqual([problem])
  })

  it.each([
    ['menyala', '(type 0x12)0xffffffff'],
    ['tidak ada', null],
  ])('menolak allowBackup yang %s', (_label, value) => {
    const tree = manifestTree().replace(
      'android:allowBackup(0x01010280)=(type 0x12)0x0',
      value ? `android:allowBackup(0x01010280)=${value}` : 'android:label="x"',
    )

    expect(findManifestProblems({ badging: GOOD_BADGING, manifestTree: tree })).toEqual([
      'allowBackup bukan false',
    ])
  })

  it('menolak APK tanpa dataExtractionRules', () => {
    const tree = manifestTree().replace('android:dataExtractionRules', 'android:lain')

    expect(findManifestProblems({ badging: GOOD_BADGING, manifestTree: tree })).toEqual([
      'dataExtractionRules tidak ada',
    ])
  })

  it('menolak skema varian uji', () => {
    const tree = manifestTree({ scheme: 'kefintrack-dev' })

    expect(findManifestProblems({ badging: GOOD_BADGING, manifestTree: tree })).toHaveLength(1)
  })

  it('menolak keluaran kosong', () => {
    expect(findManifestProblems({ badging: '', manifestTree: '' })).not.toEqual([])
  })
})

describe('findDeepLinkSchemes', () => {
  it('mengabaikan skema di dalam queries', () => {
    expect(findDeepLinkSchemes(manifestTree())).toEqual(['kefintrack'])
  })
})

describe('findSignerProblem', () => {
  it('menolak sertifikat debug', () => {
    const certificates = 'Signer #1 certificate DN: CN=Android Debug, OU=Android, C=US'

    expect(findSignerProblem(certificates)).toBe('APK bertanda tangan kunci debug')
  })

  it('menolak keluaran tanpa sertifikat', () => {
    expect(findSignerProblem('DOES NOT VERIFY')).not.toBeNull()
  })

  it('meloloskan sertifikat milik sendiri', () => {
    expect(findSignerProblem('Signer #1 certificate DN: CN=Pemilik')).toBeNull()
  })
})

describe('isInsideFolder', () => {
  const repo = path.resolve('repo')

  it.each(['kunci.jks', 'android/app/kunci.jks', '..kunci.jks'])(
    'menganggap %s di dalam',
    (file) => {
      expect(isInsideFolder(path.join(repo, file), repo)).toBe(true)
    },
  )

  it.each(['../kunci.jks', '../repo-lain/kunci.jks'])('menganggap %s di luar', (file) => {
    expect(isInsideFolder(path.join(repo, file), repo)).toBe(false)
  })
})

describe('script apk', () => {
  it('terdaftar di package.json', () => {
    expect(packageJson.scripts.apk).toBe('node tools/build-apk.js')
  })
})
