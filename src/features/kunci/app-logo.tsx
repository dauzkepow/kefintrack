/** Logo huruf K (DESIGN 2.6). */
import Svg, { G, Path, Rect } from 'react-native-svg'

import colors from '@/constants/colors'
import { LOGO_SIZE } from '@/constants/layout'

/**
 * Menampilkan logo aplikasi. Hanya hiasan, tidak dibaca pembaca layar.
 *
 * @returns gambar vektor persegi.
 */
export function AppLogo() {
  return (
    <Svg width={LOGO_SIZE} height={LOGO_SIZE} viewBox="0 0 96 96">
      <Rect width={96} height={96} rx={24} fill={colors.primary.DEFAULT} />
      <G
        fill="none"
        stroke={colors.surface.DEFAULT}
        strokeWidth={10}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Path d="M32 24v48" />
        <Path d="M32 52l30-28" />
        <Path d="M45 40l21 32" />
        <Path d="M50 24h12v12" />
      </G>
    </Svg>
  )
}
