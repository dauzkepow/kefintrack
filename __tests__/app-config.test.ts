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
