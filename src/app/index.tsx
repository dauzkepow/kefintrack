/** Layar awal sementara; diganti menu bawah dan Beranda pada task 2. */
import { StyleSheet, Text, View } from 'react-native'

import { APP_NAME } from '@/constants/app'

/**
 * Menampilkan nama aplikasi di tengah layar sebagai bukti kerangka berjalan.
 * Tanpa props.
 *
 * @returns tampilan layar awal.
 */
export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header">{APP_NAME}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
