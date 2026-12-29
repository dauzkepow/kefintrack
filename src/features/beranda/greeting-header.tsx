/** Kepala Beranda: avatar dan sapaan (DESIGN L-04 urutan 1). */
import { View } from 'react-native'

import { AppText } from '@/components/app-text'
import { GREETING_TEXT } from '@/constants/texts'
import { Avatar } from '@/features/beranda/avatar'
import { getGreeting, getMillisecondsUntilNextGreeting } from '@/features/beranda/greeting'
import { useNickname } from '@/features/pengaturan/use-nickname'
import { useNow } from '@/features/transaksi/use-now'
import { DEFAULT_NICKNAME } from '@/lib/validate-nickname'

// Nama panjang di layar 360 dp dengan huruf besar dikecilkan sedikit, bukan dipotong.
const MINIMUM_GREETING_SCALE = 0.8

/**
 * Menampilkan avatar dan "Selamat pagi, <nama>", maksimal 2 baris. Tanpa props.
 *
 * Sapaan menunggu nama terbaca agar nama bawaan tidak sempat berkedip; bila gagal dibaca,
 * nama bawaan dipakai karena sapaan tidak memuat data keuangan.
 *
 * @returns kepala layar.
 */
export function GreetingHeader() {
  const now = useNow(getMillisecondsUntilNextGreeting)
  const { nickname, isFailed } = useNickname()
  const name = isFailed ? DEFAULT_NICKNAME : nickname

  return (
    // Tinggi tetap minimal setinggi avatar, jadi isi di bawahnya tidak melompat saat memuat.
    <View className="flex-row items-center gap-3">
      <Avatar />
      {name !== undefined && (
        <View className="flex-1">
          <AppText
            variant="title"
            accessibilityRole="header"
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={MINIMUM_GREETING_SCALE}
          >
            {GREETING_TEXT.full(getGreeting(now), name)}
          </AppText>
        </View>
      )}
    </View>
  )
}
