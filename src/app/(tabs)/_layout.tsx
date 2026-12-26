/** Navigator menu bawah: Beranda, Transaksi, Tanya, Pengaturan. */
import { Tabs } from 'expo-router/js-tabs'

import colors from '@/constants/colors'
import { MainTabBar, type MainTabBarProps } from '@/features/navigation/main-tab-bar'

/**
 * Merender menu bawah buatan sendiri untuk navigator tab.
 *
 * @param props prop bilah tab dari navigator.
 * @returns menu bawah aplikasi.
 */
const renderTabBar = (props: MainTabBarProps) => <MainTabBar {...props} />

/**
 * Menyusun empat layar menu tanpa kepala bawaan; pindah menu tanpa animasi.
 *
 * @returns navigator tab.
 */
export default function TabsLayout() {
  return (
    <Tabs
      tabBar={renderTabBar}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="transaksi" />
      <Tabs.Screen name="tanya" />
      <Tabs.Screen name="pengaturan" />
    </Tabs>
  )
}
