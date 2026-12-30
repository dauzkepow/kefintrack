/** Keadaan kamera tidak bisa dipakai: izin ditolak, atau kamera dan izinnya gagal. */
import { ArrowClockwiseIcon } from 'phosphor-react-native/src/icons/ArrowClockwise'
import { CameraSlashIcon } from 'phosphor-react-native/src/icons/CameraSlash'
import { GearSixIcon } from 'phosphor-react-native/src/icons/GearSix'
import { WarningCircleIcon } from 'phosphor-react-native/src/icons/WarningCircle'
import { Linking, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { ScreenHeader } from '@/components/screen-header'
import { StateMessage, type StateMessageProps } from '@/components/state-message'
import colors from '@/constants/colors'
import { SCAN_TEXT } from '@/constants/texts'
import { toErrorCode } from '@/lib/errors'

/** Prop BlockedLayout: pesan, satu jalan keluar, dan aksi kembali. */
type BlockedLayoutProps = Omit<StateMessageProps, 'iconColor'> & {
  onBack: () => void
}

/** Prop CameraDenied: aksi kembali. */
type CameraDeniedProps = Pick<BlockedLayoutProps, 'onBack'>

/** Prop ScanFailed: aksi kembali dan ulangi. */
type ScanFailedProps = CameraDeniedProps & {
  onRetry: () => void
}

/** Membuka halaman Info aplikasi Kefintrack di pengaturan HP. */
function openPhoneSettings(): void {
  Linking.openSettings().catch((error: unknown) => console.warn(toErrorCode(error)))
}

/**
 * Menampilkan penyebab kamera tidak tampil, dengan tombol kembali di kiri atas.
 *
 * @param props `onBack` menutup layar; sisanya diteruskan ke `StateMessage`.
 * @returns tampilan satu layar penuh.
 */
function BlockedLayout({ onBack, ...message }: BlockedLayoutProps) {
  const insets = useSafeAreaInsets()

  return (
    <View
      className="flex-1 bg-bg px-4"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <ScreenHeader title={SCAN_TEXT.title} backLabel={SCAN_TEXT.back} onBack={onBack} />
      <StateMessage {...message} iconColor={colors.danger.DEFAULT} />
    </View>
  )
}

/**
 * Izin kamera ditolak: jalan keluarnya lewat pengaturan HP.
 *
 * @param props `onBack` menutup layar.
 * @returns tampilan satu layar penuh. Efek samping: tombolnya membuka pengaturan HP.
 */
export function CameraDenied({ onBack }: CameraDeniedProps) {
  return (
    <BlockedLayout
      icon={CameraSlashIcon}
      title={SCAN_TEXT.permissionDenied}
      actionLabel={SCAN_TEXT.openSettings}
      actionIcon={GearSixIcon}
      onAction={openPhoneSettings}
      onBack={onBack}
    />
  )
}

/**
 * Kamera, pengolahan foto, atau pembacaan izin gagal.
 *
 * @param props `onBack` menutup layar; `onRetry` mengulang.
 * @returns tampilan satu layar penuh.
 */
export function ScanFailed({ onBack, onRetry }: ScanFailedProps) {
  return (
    <BlockedLayout
      icon={WarningCircleIcon}
      title={SCAN_TEXT.failed}
      actionLabel={SCAN_TEXT.retry}
      actionIcon={ArrowClockwiseIcon}
      onAction={onRetry}
      onBack={onBack}
    />
  )
}
