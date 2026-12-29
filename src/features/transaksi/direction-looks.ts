/** Tampilan arah uang: warna dan panah tiap jenis transaksi (DESIGN bagian 1). */
import { ArrowDownIcon } from 'phosphor-react-native/src/icons/ArrowDown'
import { ArrowUpIcon } from 'phosphor-react-native/src/icons/ArrowUp'

import colors from '@/constants/colors'

// Arah uang ditandai tanda, panah, dan warna sekaligus.
export const DIRECTION_LOOKS = {
  income: { tone: 'success', arrow: ArrowDownIcon, color: colors.success.DEFAULT },
  expense: { tone: 'danger', arrow: ArrowUpIcon, color: colors.danger.DEFAULT },
  transfer: { tone: 'muted', arrow: null, color: undefined },
} as const

/** Gaya angka selebar sama untuk nominal. */
export const TABULAR_NUMBERS = { fontVariant: ['tabular-nums' as const] }
