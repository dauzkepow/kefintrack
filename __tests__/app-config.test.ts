/** Test konfigurasi Expo: identitas aplikasi per varian, pengaman data, dan mode terang. */
import { createConfig } from '../app.config'
import packageJson from '../package.json'

describe('createConfig', () => {
  it('memakai identitas aplikasi harian hanya untuk varian production', () => {
    const config = createConfig('production')

    expect(config.name).toBe('Kefintrack')
    expect(config.android?.package).toBe('id.kefintrack.app')
  })

  it.each([undefined, '', 'development', 'Production', 'prod'])(
    'jatuh ke identitas uji untuk APP_VARIANT=%p',
    (variant) => {
      const config = createConfig(variant)

      expect(config.name).toBe('Kefintrack Dev')
      expect(config.android?.package).toBe('id.kefintrack.app.dev')
    },
  )

  it('membuang tiga izin yang tidak dipakai dari varian production', () => {
    expect(createConfig('production').android?.blockedPermissions).toEqual([
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
    ])
  })

  it.each([undefined, 'development'])('tidak memblokir izin pada varian %p', (variant) => {
    expect(createConfig(variant).android?.blockedPermissions).toEqual([])
  })

  it.each(['production', 'development'])('memberi versionCode bulat positif pada %s', (variant) => {
    const versionCode = createConfig(variant).android?.versionCode

    expect(Number.isInteger(versionCode)).toBe(true)
    expect(versionCode).toBeGreaterThan(0)
  })

  it('memberi skema tautan berbeda untuk tiap varian', () => {
    expect(createConfig('production').scheme).toBe('kefintrack')
    expect(createConfig('development').scheme).toBe('kefintrack-dev')
  })

  it('memakai skema bawaan dev client hanya di varian uji', () => {
    expect(createConfig('production').plugins).toContainEqual([
      'expo-dev-client',
      { addGeneratedScheme: false },
    ])
    expect(createConfig(undefined).plugins).toContainEqual([
      'expo-dev-client',
      { addGeneratedScheme: true },
    ])
  })

  it.each(['production', 'development'])('memasang larangan salin data pada %s', (variant) => {
    expect(createConfig(variant).plugins).toContain('./plugins/with-data-extraction-rules')
  })

  it.each(['production', 'development'])(
    'mencegah expo-secure-store mengisi aturan cadangan pada %s',
    (variant) => {
      expect(createConfig(variant).plugins).toContainEqual([
        'expo-secure-store',
        { configureAndroidBackup: false },
      ])
    },
  )

  it.each(['production', 'development'])(
    'menyembunyikan pratinjau recent apps pada %s',
    (variant) => {
      expect(createConfig(variant).plugins).toContain('./plugins/with-hidden-recents-preview')
    },
  )

  it.each(['production', 'development'])('tidak meminta mikrofon pada %s', (variant) => {
    expect(createConfig(variant).plugins).toContainEqual([
      'expo-camera',
      expect.objectContaining({ microphonePermission: false, recordAudioAndroid: false }),
    ])
  })

  it.each(['production', 'development'])('mengunci mode terang pada varian %s', (variant) => {
    expect(createConfig(variant).userInterfaceStyle).toBe('light')
  })

  it('memasang expo-system-ui agar mode terang berlaku di Android', () => {
    expect(packageJson.dependencies).toHaveProperty('expo-system-ui')
  })

  it.each(['production', 'development'])(
    'mematikan cadangan Android dan mengunci potret pada varian %s',
    (variant) => {
      const config = createConfig(variant)

      expect(config.android?.allowBackup).toBe(false)
      expect(config.orientation).toBe('portrait')
    },
  )
})
