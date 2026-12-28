/** Keadaan gagal satu layar penuh: ikon, judul, dan satu tombol (DESIGN bagian 5). */
import { WarningCircleIcon } from 'phosphor-react-native/src/icons/WarningCircle'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { StateMessage, type StateMessageProps } from '@/components/state-message'
import colors from '@/constants/colors'

/** Prop ErrorState: judul masalah dan satu jalan keluar. */
type ErrorStateProps = Pick<StateMessageProps, 'title' | 'actionLabel' | 'actionIcon' | 'onAction'>

/**
 * Menampilkan kegagalan di seluruh layar, menghormati status bar dan garis gestur.
 *
 * @param props `title` masalahnya; `actionLabel`, `actionIcon`, `onAction` tombolnya.
 * @returns tampilan satu layar penuh.
 */
export function ErrorState(props: ErrorStateProps) {
  const insets = useSafeAreaInsets()

  return (
    <View
      className="flex-1 bg-bg px-4"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <StateMessage {...props} icon={WarningCircleIcon} iconColor={colors.danger.DEFAULT} />
    </View>
  )
}
