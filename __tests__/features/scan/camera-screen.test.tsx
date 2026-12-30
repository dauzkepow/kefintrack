/** Test layar kamera: izin, potret, pratinjau, pembersihan foto, dan keadaan terkunci. */
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { router } from 'expo-router'
import { AppState, Linking, type AppStateStatus } from 'react-native'

import { CoveredContext } from '@/components/covered-context'
import { CameraScreen } from '@/features/scan/camera-screen'
import { discardTempPhoto, preparePhoto } from '@/services/photos'

type MockPermission = { granted: boolean; canAskAgain: boolean } | null

const mockRequest = jest.fn()
const mockRefresh = jest.fn()
const mockTakePicture = jest.fn()
let mockPermission: MockPermission
let mockIsReadyAtOnce: boolean
let mockReportReady: () => void
let mockSetPermission: (permission: MockPermission) => void

jest.mock('expo-camera', () => {
  const React = jest.requireActual('react')
  const { Text } = jest.requireActual('react-native')
  return {
    useCameraPermissions: () => {
      const [permission, setPermission] = React.useState(mockPermission)
      mockSetPermission = setPermission
      return [permission, mockRequest, mockRefresh]
    },
    CameraView: ({ ref, onCameraReady }: { ref: unknown; onCameraReady: () => void }) => {
      mockReportReady = onCameraReady
      React.useEffect(() => {
        if (mockIsReadyAtOnce) onCameraReady()
      }, [onCameraReady])
      React.useImperativeHandle(ref, () => ({ takePictureAsync: mockTakePicture }))
      return <Text>kamera menyala</Text>
    },
  }
})
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn() },
}))
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }))
jest.mock('@/services/photos', () => ({ preparePhoto: jest.fn(), discardTempPhoto: jest.fn() }))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))

const GRANTED = { granted: true, canAskAgain: true }
const NOT_ASKED = { granted: false, canAskAgain: true }
const BLOCKED = { granted: false, canAskAgain: false }

let changeAppState: (state: AppStateStatus) => void

/** Layar kamera dengan status tertutup kunci yang bisa diatur. */
const screenWith = (isCovered: boolean) => (
  <CoveredContext.Provider value={isCovered}>
    <CameraScreen />
  </CoveredContext.Provider>
)

/** Menekan tombol menurut namanya. */
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }))

beforeEach(() => {
  jest.clearAllMocks()
  mockPermission = GRANTED
  mockIsReadyAtOnce = true
  jest.mocked(router.canGoBack).mockReturnValue(true)
  mockRequest.mockResolvedValue(GRANTED)
  mockRefresh.mockResolvedValue(GRANTED)
  mockTakePicture.mockResolvedValue({ uri: 'asli.jpg' })
  jest.mocked(preparePhoto).mockResolvedValue('kecil.jpg')
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    changeAppState = listener
    return { remove: jest.fn() }
  })
})

it('meminta izin sekali saat layar dibuka, lalu menampilkan kamera', async () => {
  mockPermission = NOT_ASKED
  mockRequest.mockImplementation(async () => mockSetPermission(GRANTED))

  await render(screenWith(false))

  expect(mockRequest).toHaveBeenCalledTimes(1)
  expect(screen.getByText('kamera menyala')).toBeOnTheScreen()
  expect(screen.getByText('Pastikan total terlihat jelas')).toBeOnTheScreen()
})

it('menampilkan jalan ke pengaturan HP saat izin ditolak, tanpa meminta berulang', async () => {
  mockPermission = NOT_ASKED
  mockRequest.mockImplementation(async () => mockSetPermission(NOT_ASKED))
  const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue()

  await render(screenWith(false))
  await act(async () => changeAppState('active'))

  expect(screen.getByText('Izin kamera belum diberikan')).toBeOnTheScreen()
  expect(screen.queryByText('kamera menyala')).toBeNull()
  expect(mockRequest).toHaveBeenCalledTimes(1)
  await press('Buka pengaturan HP')
  expect(openSettings).toHaveBeenCalledTimes(1)
})

it('langsung menampilkan penolakan saat izin tidak bisa diminta lagi', async () => {
  mockPermission = BLOCKED

  await render(screenWith(false))

  expect(screen.getByText('Izin kamera belum diberikan')).toBeOnTheScreen()
  expect(mockRequest).not.toHaveBeenCalled()
  await press('Kembali')
  expect(router.back).toHaveBeenCalled()
})

it('membaca ulang izin saat kembali dari pengaturan HP', async () => {
  mockPermission = BLOCKED
  mockRefresh.mockImplementation(async () => mockSetPermission(GRANTED))
  await render(screenWith(false))

  await act(async () => changeAppState('active'))

  expect(screen.getByText('kamera menyala')).toBeOnTheScreen()
})

it('tidak meminta izin dan tidak menyalakan kamera selama tertutup kunci', async () => {
  mockPermission = NOT_ASKED
  await render(screenWith(true))
  expect(mockRequest).not.toHaveBeenCalled()

  await act(async () => mockSetPermission(GRANTED))

  expect(screen.queryByText('kamera menyala')).toBeNull()
})

it('mematikan kamera saat terkunci dan menyalakannya lagi setelah dibuka', async () => {
  const view = await render(screenWith(false))

  await view.rerender(screenWith(true))
  expect(screen.queryByText('kamera menyala')).toBeNull()
  await view.rerender(screenWith(false))

  expect(screen.getByText('kamera menyala')).toBeOnTheScreen()
})

it('memotret, mengecilkan, lalu menampilkan foto diam', async () => {
  await render(screenWith(false))

  await press('Potret')

  expect(preparePhoto).toHaveBeenCalledWith('asli.jpg')
  expect(screen.getByLabelText('Foto nota')).toHaveProp('source', { uri: 'kecil.jpg' })
  expect(screen.queryByText('kamera menyala')).toBeNull()
})

it('membuang foto lewat "Batal" dan kembali ke kamera', async () => {
  await render(screenWith(false))
  await press('Potret')

  await press('Batal')

  expect(discardTempPhoto).toHaveBeenCalledWith('kecil.jpg')
  expect(screen.getByText('kamera menyala')).toBeOnTheScreen()
})

it('membuang foto saat layar ditutup', async () => {
  const view = await render(screenWith(false))
  await press('Potret')

  await view.unmount()

  expect(discardTempPhoto).toHaveBeenCalledWith('kecil.jpg')
})

it('membuang hasil yang datang setelah dibatalkan', async () => {
  let finish: (uri: string) => void = () => {}
  jest.mocked(preparePhoto).mockReturnValue(new Promise<string>((resolve) => (finish = resolve)))
  await render(screenWith(false))
  await press('Potret')
  expect(screen.getByText('Membaca nota...')).toBeOnTheScreen()

  await press('Batal')
  await act(async () => finish('terlambat.jpg'))

  expect(discardTempPhoto).toHaveBeenCalledWith('terlambat.jpg')
  expect(screen.queryByLabelText('Foto nota')).toBeNull()
})

it('menampilkan "Coba lagi" saat potret gagal, lalu kembali ke kamera', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  mockTakePicture.mockRejectedValue(new Error('gagal'))
  await render(screenWith(false))

  await press('Potret')
  expect(screen.getByText('Gagal. Coba lagi.')).toBeOnTheScreen()
  await press('Coba lagi')

  expect(screen.getByText('kamera menyala')).toBeOnTheScreen()
  warn.mockRestore()
})

it('menutup layar lewat tombol tutup', async () => {
  await render(screenWith(false))

  await press('Tutup')

  expect(router.back).toHaveBeenCalled()
})

it('menonaktifkan "Potret" sampai kamera siap', async () => {
  mockIsReadyAtOnce = false
  await render(screenWith(false))
  expect(screen.getByRole('button', { name: 'Potret' })).toBeDisabled()
  await press('Potret')
  expect(mockTakePicture).not.toHaveBeenCalled()

  await act(async () => mockReportReady())
  await press('Potret')

  expect(mockTakePicture).toHaveBeenCalledTimes(1)
})

it.each([
  ['dibuka kuncinya', 'lock'],
  ['"Batal" dari foto diam', 'cancel'],
  ['"Coba lagi"', 'retry'],
])('menunggu kamera siap lagi setelah %s', async (_label, cause) => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  const view = await render(screenWith(false))
  mockIsReadyAtOnce = false

  if (cause === 'lock') {
    await view.rerender(screenWith(true))
    await view.rerender(screenWith(false))
  } else if (cause === 'cancel') {
    await press('Potret')
    await press('Batal')
  } else {
    mockTakePicture.mockRejectedValueOnce(new Error('gagal'))
    await press('Potret')
    await press('Coba lagi')
  }

  expect(screen.getByRole('button', { name: 'Potret' })).toBeDisabled()
  warn.mockRestore()
})

it.each(['Tutup', 'Kembali'])('ke Beranda lewat "%s" bila tidak ada riwayat', async (name) => {
  jest.mocked(router.canGoBack).mockReturnValue(false)
  if (name === 'Kembali') mockPermission = BLOCKED
  await render(screenWith(false))

  await press(name)

  expect(router.replace).toHaveBeenCalledWith('/')
  expect(router.back).not.toHaveBeenCalled()
})

it('tetap punya tombol tutup selama izin belum terbaca', async () => {
  mockPermission = null
  mockRefresh.mockReturnValue(new Promise(() => {}))
  await render(screenWith(false))

  await press('Tutup')

  expect(router.back).toHaveBeenCalled()
})

it('menawarkan "Coba lagi" saat izin gagal dibaca, lalu membaca ulang', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  mockPermission = null
  mockRefresh.mockRejectedValueOnce(new Error('gagal'))
  mockRefresh.mockImplementation(async () => mockSetPermission(GRANTED))
  await render(screenWith(false))
  expect(screen.getByText('Gagal. Coba lagi.')).toBeOnTheScreen()
  expect(warn).toHaveBeenCalledWith('UNKNOWN')

  await press('Coba lagi')

  expect(screen.getByText('kamera menyala')).toBeOnTheScreen()
  warn.mockRestore()
})

it('mengulang permintaan izin lewat "Coba lagi" saat permintaannya gagal', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  mockPermission = NOT_ASKED
  mockRequest.mockRejectedValueOnce(new Error('gagal'))
  mockRequest.mockImplementation(async () => mockSetPermission(GRANTED))
  await render(screenWith(false))
  expect(screen.getByText('Gagal. Coba lagi.')).toBeOnTheScreen()
  expect(mockRequest).toHaveBeenCalledTimes(1)

  await press('Coba lagi')

  expect(mockRequest).toHaveBeenCalledTimes(2)
  expect(screen.getByText('kamera menyala')).toBeOnTheScreen()
  warn.mockRestore()
})
