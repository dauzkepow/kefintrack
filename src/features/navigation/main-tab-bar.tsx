/** Penghubung navigasi tab expo-router dengan menu bawah dan sheet tombol +. */
import type { Tabs } from 'expo-router/js-tabs'
import { ChatCircleIcon } from 'phosphor-react-native/src/icons/ChatCircle'
import { GearSixIcon } from 'phosphor-react-native/src/icons/GearSix'
import { HouseIcon } from 'phosphor-react-native/src/icons/House'
import { ListBulletsIcon } from 'phosphor-react-native/src/icons/ListBullets'
import { useCallback, useState, type ComponentProps } from 'react'

import { BottomBar } from '@/components/bottom-bar'
import { ADD_TEXT, MENU_TEXT } from '@/constants/texts'
import { AddOptionsSheet } from '@/features/tambah/add-options-sheet'
import { useKeyboardVisible } from '@/features/navigation/use-keyboard-visible'

/** Prop yang diberikan navigator tab expo-router ke bilah tab buatan sendiri. */
export type MainTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0]

/** Menu berurutan; `name` sama dengan nama file rute di `src/app/(tabs)/`. */
const MENU_ITEMS = [
  { name: 'index', label: MENU_TEXT.home, icon: HouseIcon },
  { name: 'transaksi', label: MENU_TEXT.transactions, icon: ListBulletsIcon },
  { name: 'tanya', label: MENU_TEXT.ask, icon: ChatCircleIcon },
  { name: 'pengaturan', label: MENU_TEXT.settings, icon: GearSixIcon },
]

/**
 * Menangani ketukan satu menu: memberi tahu pendengar `tabPress`, lalu pindah rute.
 * Efek samping: tidak pindah bila menu sudah aktif atau event dibatalkan.
 *
 * @param name nama rute menu yang diketuk.
 * @param tabBar `state` dan `navigation` dari navigator tab.
 */
function pressTab(name: string, { state, navigation }: MainTabBarProps): void {
  const route = state.routes.find((candidate) => candidate.name === name)
  if (!route) return
  const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })
  if (name !== state.routes[state.index]?.name && !event.defaultPrevented) navigation.navigate(name)
}

/**
 * Menampilkan menu bawah untuk navigator tab dan membuka sheet tombol +.
 * Efek samping: berpindah rute saat menu diketuk. Menu disembunyikan saat keyboard terbuka.
 *
 * @param props `state` dan `navigation` dari navigator tab.
 * @returns menu bawah beserta sheet, atau hanya sheet saat keyboard terbuka.
 */
export function MainTabBar(props: MainTabBarProps) {
  const [isAddOpen, setIsAddOpen] = useState(false)
  /** Menutup sheet; identitasnya tetap agar penanggap usap tidak dibuat ulang. */
  const closeAdd = useCallback(() => setIsAddOpen(false), [])
  const isKeyboardVisible = useKeyboardVisible()
  const activeName = props.state.routes[props.state.index]?.name

  const items = MENU_ITEMS.map(({ name, label, icon }) => ({
    key: name,
    label,
    icon,
    isActive: name === activeName,
    onPress: () => pressTab(name, props),
  }))

  return (
    <>
      {!isKeyboardVisible && (
        <BottomBar items={items} addLabel={ADD_TEXT.add} onPressAdd={() => setIsAddOpen(true)} />
      )}
      <AddOptionsSheet isVisible={isAddOpen} onClose={closeAdd} />
    </>
  )
}
