/** Avatar kartun datar di kepala Beranda (DESIGN 2.6); hiasan saja, warna dari token. */
import { View } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'

import colors from '@/constants/colors'
import { AVATAR_SIZE } from '@/constants/layout'

/**
 * Menggambar orang berambut pendek dengan kaus biru. Tidak bisa ditekan dan disembunyikan
 * dari pembaca layar. Tanpa props.
 *
 * @returns gambar bulat 48 dp.
 */
export function Avatar() {
  return (
    <View
      testID="avatar"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="overflow-hidden rounded-full"
    >
      <Svg width={AVATAR_SIZE} height={AVATAR_SIZE} viewBox="0 0 48 48">
        <Circle cx={24} cy={24} r={24} fill={colors.primary.soft} />
        {/* Kaus */}
        <Path d="M8 48c0-10 7-15 16-15s16 5 16 15z" fill={colors.primary.DEFAULT} />
        {/* Kepala */}
        <Circle cx={24} cy={21} r={11} fill={colors.warning.soft} />
        {/* Rambut pendek */}
        <Path
          d="M13 21c-1-9 4-13 11-13s12 4 11 13c-2-4-4-6-6-7-4 3-10 4-16 7z"
          fill={colors.text.DEFAULT}
        />
        {/* Mata dan senyum */}
        <Circle cx={20} cy={22} r={1.5} fill={colors.text.DEFAULT} />
        <Circle cx={28} cy={22} r={1.5} fill={colors.text.DEFAULT} />
        <Path
          d="M20 26c2 2 6 2 8 0"
          fill="none"
          stroke={colors.warning.DEFAULT}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  )
}
