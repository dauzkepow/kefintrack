/** Test pengecilan foto nota, foto sementara, dan foto permanen (file system tiruan). */
import {
  clearTempPhotos,
  deleteAllPhotos,
  deletePhoto,
  discardTempPhoto,
  findPhoto,
  keepPhoto,
  preparePhoto,
  readPhotoBase64,
} from '@/services/photos'

const mockFiles = new Set<string>()
const mockResize = jest.fn()
const mockSave = jest.fn()
const mockRelease = jest.fn()
let mockSize = { width: 3000, height: 4000 }

jest.mock('expo-crypto', () => ({ randomUUID: () => 'nota-1' }))
jest.mock('expo-file-system', () => {
  /** File atau folder tiruan; menghapus folder ikut menghapus isinya. */
  class Entry {
    uri: string
    constructor(...parts: (string | { uri: string })[]) {
      this.uri = parts.map((part) => (typeof part === 'string' ? part : part.uri)).join('/')
    }
    create() {}
    async copy(destination: { uri: string }) {
      if (!this.exists) throw new Error('tidak ada')
      mockFiles.add(destination.uri)
      // Meniru penyimpanan penuh: file tujuan sempat terbentuk sebagian.
      if (this.uri.includes('penuh')) throw new Error('penuh')
    }
    get exists() {
      return [...mockFiles].some((file) => file === this.uri || file.startsWith(`${this.uri}/`))
    }
    async base64() {
      if (!this.exists) throw new Error('tidak ada')
      return 'ZGF0YQ=='
    }
    delete() {
      if (this.uri.includes('terkunci')) throw new Error('gagal')
      for (const file of mockFiles) {
        if (file === this.uri || file.startsWith(`${this.uri}/`)) mockFiles.delete(file)
      }
    }
  }
  return { File: Entry, Directory: Entry, Paths: { cache: 'cache', document: 'doc' } }
})
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: {
    manipulate: () => ({
      resize: mockResize,
      release: mockRelease,
      renderAsync: async () => ({ ...mockSize, saveAsync: mockSave, release: mockRelease }),
    }),
  },
}))

const ORIGINAL = 'cache/Camera/asli.jpg'
const RESULT = 'cache/ImageManipulator/kecil.jpg'

beforeEach(() => {
  jest.clearAllMocks()
  mockFiles.clear()
  mockFiles.add(ORIGINAL)
  mockSize = { width: 3000, height: 4000 }
  mockSave.mockImplementation(async () => {
    mockFiles.add(RESULT)
    return { uri: RESULT }
  })
})

it.each([
  [{ width: 3000, height: 4000 }, { height: 1280 }],
  [{ width: 4000, height: 3000 }, { width: 1280 }],
])('membatasi sisi terpanjang %p menjadi 1280 px, JPEG 70%%', async (size, resize) => {
  mockSize = size

  await expect(preparePhoto(ORIGINAL)).resolves.toBe(RESULT)

  expect(mockResize).toHaveBeenCalledWith(resize)
  expect(mockSave).toHaveBeenCalledWith({ compress: 0.7, format: 'jpeg' })
})

it('tidak memperbesar foto yang sudah kecil', async () => {
  mockSize = { width: 960, height: 1280 }

  await preparePhoto(ORIGINAL)

  expect(mockResize).not.toHaveBeenCalled()
})

it('menghapus foto asli dan hanya menyisakan hasil pengecilan', async () => {
  await preparePhoto(ORIGINAL)

  expect([...mockFiles]).toEqual([RESULT])
})

it('tetap menghapus foto asli saat pengolahan gagal', async () => {
  mockSave.mockRejectedValue(new Error('penuh'))

  await expect(preparePhoto(ORIGINAL)).rejects.toMatchObject({ code: 'UNKNOWN' })

  expect(mockFiles.size).toBe(0)
})

it('melepas objek gambar native, juga saat penyimpanan gagal', async () => {
  await preparePhoto(ORIGINAL)
  expect(mockRelease).toHaveBeenCalledTimes(3)

  mockRelease.mockClear()
  mockSave.mockRejectedValue(new Error('penuh'))
  await expect(preparePhoto(ORIGINAL)).rejects.toMatchObject({ code: 'UNKNOWN' })

  expect(mockRelease).toHaveBeenCalledTimes(3)
})

it('tetap menghapus foto asli saat pelepasan objek native melempar', async () => {
  mockRelease.mockImplementationOnce(() => {
    throw new Error('sudah dilepas')
  })

  await expect(preparePhoto(ORIGINAL)).rejects.toThrow()

  expect(mockFiles.has(ORIGINAL)).toBe(false)
})

it('membaca isi foto sebagai base64, dan melempar UNKNOWN bila tidak ada', async () => {
  await expect(readPhotoBase64(ORIGINAL)).resolves.toBe('ZGF0YQ==')
  await expect(readPhotoBase64('cache/hilang.jpg')).rejects.toMatchObject({ code: 'UNKNOWN' })
})

it('menyapu sisa foto di folder kamera dan pengecil, bukan file lain', () => {
  mockFiles.add(RESULT)
  mockFiles.add('cache/lain/data.txt')

  clearTempPhotos()

  expect([...mockFiles]).toEqual(['cache/lain/data.txt'])
})

it('tidak melempar saat file tidak ada atau gagal dihapus', () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  mockFiles.add('cache/terkunci.jpg')

  expect(() => discardTempPhoto('cache/tidak-ada.jpg')).not.toThrow()
  expect(() => discardTempPhoto('cache/terkunci.jpg')).not.toThrow()

  expect(warn).toHaveBeenCalledTimes(1)
  warn.mockRestore()
})

const KEPT = 'doc/receipts/nota-1.jpg'

it('menyalin foto ke folder dokumen, di luar folder yang disapu', async () => {
  mockFiles.add(RESULT)

  await expect(keepPhoto(RESULT)).resolves.toBe('nota-1.jpg')
  // Foto sementara masih dipegang form.
  expect(mockFiles.has(RESULT)).toBe(true)
  clearTempPhotos()

  expect([...mockFiles]).toEqual([KEPT])
  expect(findPhoto('nota-1.jpg')).toBe(KEPT)
})

it('tidak meninggalkan file sebagian bila penyalinan gagal', async () => {
  mockFiles.add('cache/penuh.jpg')

  await expect(keepPhoto('cache/penuh.jpg')).rejects.toMatchObject({ code: 'UNKNOWN' })

  expect(mockFiles.has(KEPT)).toBe(false)
})

it('menghapus satu foto permanen', () => {
  mockFiles.add(KEPT)

  deletePhoto('nota-1.jpg')

  expect(mockFiles.has(KEPT)).toBe(false)
  expect(findPhoto('nota-1.jpg')).toBeNull()
})

it('mengabaikan nama file yang keluar dari folder foto', () => {
  mockFiles.add('doc/receipts/../SQLite/kefintrack.db')

  expect(findPhoto('../SQLite/kefintrack.db')).toBeNull()
  deletePhoto('../SQLite/kefintrack.db')

  expect(mockFiles.has('doc/receipts/../SQLite/kefintrack.db')).toBe(true)
})

it('menghapus semua foto permanen tanpa menyentuh dokumen lain', () => {
  mockFiles.add(KEPT)
  mockFiles.add('doc/SQLite/data.db')

  deleteAllPhotos()
  deleteAllPhotos()

  expect([...mockFiles].filter((file) => file.startsWith('doc/'))).toEqual(['doc/SQLite/data.db'])
})

it('melempar bila folder foto gagal dihapus', () => {
  mockFiles.add('doc/receipts/terkunci.jpg')
  const remove = jest.spyOn(jest.requireMock('expo-file-system').Directory.prototype, 'delete')
  remove.mockImplementationOnce(() => {
    throw new Error('gagal')
  })

  expect(() => deleteAllPhotos()).toThrow('UNKNOWN')
  remove.mockRestore()
})
