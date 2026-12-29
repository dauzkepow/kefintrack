/** Test penyaring tautan dari luar aplikasi (QA P3-6 dan P3-7). */
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

import { redirectSystemPath } from '@/app/+native-intent'
import { resolveSystemPath } from '@/lib/system-path'

/** Mengubah berkas layar di `src/app/` menjadi jalur tautan; Beranda dan layout dilewati. */
function routePaths(folder: string, prefix = ''): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      const segment = entry.name.startsWith('(') ? '' : `${entry.name}/`
      return routePaths(join(folder, entry.name), prefix + segment)
    }
    const name = entry.name.replace(/\.tsx?$/, '')
    if (/^[_+]/.test(name) || name === 'index') return []
    return [prefix + name.replace(/^\[.*\]$/, '1')]
  })
}

it.each(routePaths(join(__dirname, '../../src/app')))('meneruskan layar %s', (path) => {
  const link = `kefintrack://${path}`

  expect(resolveSystemPath(link, false)).toBe(link)
  expect(resolveSystemPath(link, true)).toBe(link)
})

it.each(['kefintrack:///', 'kefintrack://', '/', 'kefintrack:///?a=1'])(
  'mengabaikan tautan Beranda %s saat aplikasi terbuka, tetapi meneruskannya saat membuka',
  (link) => {
    expect(resolveSystemPath(link, false)).toBe('')
    expect(resolveSystemPath(link, true)).toBe(link)
  },
)

it.each(['kefintrack://entah', 'kefintrack-dev://transaksi/1/hapus', 'kefintrack://_sitemap'])(
  'tidak pernah membuka jalur tak dikenal %s',
  (link) => {
    expect(resolveSystemPath(link, false)).toBe('')
    expect(resolveSystemPath(link, true)).toBe('/')
  },
)

it('mengabaikan parameter saat mengenali layar', () => {
  const link = 'kefintrack-dev://transaksi-form?id=1'

  expect(redirectSystemPath({ path: link, initial: false })).toBe(link)
})
