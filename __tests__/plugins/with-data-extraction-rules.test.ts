/** Test plugin S-03: data tidak boleh tersalin ke cadangan awan atau HP lain. */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
  buildRulesXml,
  setRulesAttribute,
  writeRulesFile,
} from '../../plugins/with-data-extraction-rules'

/** Manifest minimal berbentuk sama dengan hasil parse Expo. */
function manifestWith(attributes: Record<string, string> = {}) {
  return {
    manifest: { application: [{ $: { 'android:name': '.MainApplication', ...attributes } }] },
  }
}

describe('buildRulesXml', () => {
  it.each(['cloud-backup', 'device-transfer'])('mengecualikan semua domain pada %s', (mode) => {
    const section = buildRulesXml().split(`<${mode}>`)[1]?.split(`</${mode}>`)[0]
    const domains = [...(section ?? '').matchAll(/<exclude domain="([a-z_]+)" path="\." \/>/g)]

    expect(domains.map((match) => match[1])).toEqual([
      'root',
      'file',
      'database',
      'sharedpref',
      'external',
      'device_root',
      'device_file',
      'device_database',
      'device_sharedpref',
    ])
  })

  it('tidak mengizinkan apa pun lewat include', () => {
    expect(buildRulesXml()).not.toContain('<include')
  })
})

describe('setRulesAttribute', () => {
  it.each<Record<string, string>>([
    {},
    { 'android:dataExtractionRules': '@xml/data_extraction_rules' },
  ])('menunjuk aturan dari application (awal %p)', (attributes) => {
    const manifest = setRulesAttribute(manifestWith(attributes))

    expect(manifest.manifest.application[0].$).toHaveProperty(
      ['android:dataExtractionRules'],
      '@xml/data_extraction_rules',
    )
  })

  it('menolak menimpa aturan milik plugin lain', () => {
    const manifest = manifestWith({ 'android:dataExtractionRules': '@xml/lain' })

    expect(() => setRulesAttribute(manifest)).toThrow('@xml/lain')
  })
})

describe('writeRulesFile', () => {
  it('menulis file di res/xml', () => {
    const androidDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kefintrack-rules-'))

    try {
      writeRulesFile(androidDir)
      const file = path.join(androidDir, 'app/src/main/res/xml/data_extraction_rules.xml')

      expect(fs.readFileSync(file, 'utf8')).toBe(buildRulesXml())
    } finally {
      fs.rmSync(androidDir, { recursive: true, force: true })
    }
  })
})
