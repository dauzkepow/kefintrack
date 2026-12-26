/** Menu bawah dengan tombol + di tengah (DESIGN bagian 3). */
import type { Icon } from 'phosphor-react-native'
import { PlusIcon } from 'phosphor-react-native/src/icons/Plus'
import { Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText } from '@/components/app-text'
import colors from '@/constants/colors'
import { ELEVATION, ICON_SIZE } from '@/constants/layout'

/** Data satu menu di bilah bawah. */
export type BottomBarItem = {
  key: string
  label: string
  icon: Icon
  isActive: boolean
  onPress: () => void
}

/** Prop BottomBar: daftar menu dan tombol +. */
type BottomBarProps = {
  items: BottomBarItem[]
  addLabel: string
  onPressAdd: () => void
}

/**
 * Satu menu: ikon di atas label. Menu aktif memakai ikon `fill` dan warna `primary`.
 *
 * @param props isi `BottomBarItem` tanpa `key`.
 * @returns tombol menu.
 */
function MenuButton({ label, icon: MenuIcon, isActive, onPress }: Omit<BottomBarItem, 'key'>) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isActive }}
      onPress={onPress}
      className="min-h-16 flex-1 items-center justify-center gap-1 active:bg-surface-muted"
    >
      <MenuIcon
        size={ICON_SIZE.button}
        weight={isActive ? 'fill' : 'regular'}
        color={isActive ? colors.primary.DEFAULT : colors.border}
      />
      {/* Label panjang ("Pengaturan") mengecil di layar sempit, tidak dipotong. */}
      <AppText
        variant="caption"
        tone={isActive ? 'primary' : 'muted'}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {label}
      </AppText>
    </Pressable>
  )
}

/**
 * Menampilkan menu dalam dua kelompok yang mengapit tombol +.
 *
 * @param props `items` menu berurutan; `addLabel` label pembaca layar tombol +;
 *   `onPressAdd` aksi tombol +.
 * @returns bilah menu bawah.
 */
export function BottomBar({ items, addLabel, onPressAdd }: BottomBarProps) {
  const insets = useSafeAreaInsets()
  const middle = Math.ceil(items.length / 2)
  const renderItem = ({ key, ...item }: BottomBarItem) => <MenuButton key={key} {...item} />

  return (
    <View
      className="flex-row items-center border-t border-surface-muted bg-surface"
      style={{ paddingBottom: insets.bottom }}
    >
      {items.slice(0, middle).map(renderItem)}
      <View className="w-16 items-center">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={addLabel}
          onPress={onPressAdd}
          className="h-14 w-14 items-center justify-center rounded-full bg-primary active:scale-pressed active:bg-primary-pressed"
          style={{ elevation: ELEVATION }}
        >
          <PlusIcon size={ICON_SIZE.add} color={colors.surface.DEFAULT} />
        </Pressable>
      </View>
      {items.slice(middle).map(renderItem)}
    </View>
  )
}
