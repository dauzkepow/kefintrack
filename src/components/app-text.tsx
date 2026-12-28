/** Teks berhuruf Plus Jakarta Sans dengan gaya dari token DESIGN 2.2. */
import { Text, type TextProps } from 'react-native'

import { MAX_FONT_SCALE } from '@/constants/layout'

const VARIANT_CLASSES = {
  title: 'font-bold text-title',
  subtitle: 'font-semibold text-subtitle',
  amount: 'font-extrabold text-amount',
  body: 'font-medium text-body',
  button: 'font-semibold text-body',
  caption: 'font-medium text-caption',
  // Uang di baris daftar selalu tebal (DESIGN bagian 1).
  money: 'font-bold text-body',
}

const TONE_CLASSES = {
  default: 'text-text',
  muted: 'text-text-muted',
  primary: 'text-primary',
  onPrimary: 'text-surface',
  onSoft: 'text-primary-pressed',
  danger: 'text-danger',
  success: 'text-success',
}

/** Prop AppText: prop Text ditambah pilihan gaya token. */
type AppTextProps = TextProps & {
  variant?: keyof typeof VARIANT_CLASSES
  tone?: keyof typeof TONE_CLASSES
}

/**
 * Menampilkan teks dengan ukuran dan warna token. Pembesaran huruf dibatasi 1,3 kali.
 *
 * @param props `variant` (ukuran dan tebal), `tone` (warna), dan prop `Text` lainnya.
 * @returns elemen teks.
 */
export function AppText({ variant = 'body', tone = 'default', ...textProps }: AppTextProps) {
  return (
    <Text
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      className={`${VARIANT_CLASSES[variant]} ${TONE_CLASSES[tone]}`}
      {...textProps}
    />
  )
}
