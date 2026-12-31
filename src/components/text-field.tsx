/** Isian berlabel: teks, biaya, dan nominal (DESIGN bagian 5). */
import { useState, type ReactNode, type Ref } from 'react'
import { TextInput, View, type TextInputProps } from 'react-native'

import { AppText } from '@/components/app-text'
import { FieldError } from '@/components/field-error'
import colors from '@/constants/colors'
import { MAX_FONT_SCALE } from '@/constants/layout'

const BOX_CLASSES = {
  default: 'min-h-button rounded-xl bg-surface px-4',
  // Nominal hanya bergaris bawah, sesuai wujud visual L-07.
  amount: 'pb-1',
}

const BORDER_WIDTH_CLASSES = {
  default: { idle: 'border', active: 'border-2' },
  amount: { idle: 'border-b-2', active: 'border-b-2' },
}

const INPUT_CLASSES = {
  default: 'font-medium text-body text-text',
  amount: 'font-extrabold text-input text-text',
}

/** Prop TextField: label, variasi, awalan, hitungan huruf, error, tombol akhir, dan prop TextInput. */
type TextFieldProps = TextInputProps & {
  label: string
  variant?: keyof typeof BOX_CLASSES
  prefix?: string
  counter?: string
  errorMessage?: string
  trailing?: ReactNode
  ref?: Ref<TextInput>
}

/**
 * Memilih garis tepi: merah saat error, biru saat fokus.
 *
 * @param variant variasi isian.
 * @param isFocused isian sedang diketik.
 * @param isInvalid isian punya pesan error.
 * @returns kelas garis tepi.
 */
function getBorderClass(
  variant: keyof typeof BOX_CLASSES,
  isFocused: boolean,
  isInvalid: boolean,
): string {
  const width = BORDER_WIDTH_CLASSES[variant][isFocused ? 'active' : 'idle']
  if (isInvalid) return `${width} border-danger`
  return `${width} ${isFocused ? 'border-primary' : 'border-border'}`
}

/**
 * Menampilkan label yang selalu terlihat, kotak isian, dan pesan error.
 *
 * @param props `label` (juga label pembaca layar); `variant`; `prefix` misalnya "Rp";
 *   `counter` hitungan huruf di kanan label; `errorMessage`; `trailing` elemen di ujung kanan
 *   kotak, misalnya tombol mata; `ref` ke TextInput; prop `TextInput` lainnya.
 * @returns isian.
 */
export function TextField({
  label,
  variant = 'default',
  prefix,
  counter,
  errorMessage,
  trailing,
  ref,
  ...inputProps
}: TextFieldProps) {
  const [isFocused, setIsFocused] = useState(false)
  const borderClass = getBorderClass(variant, isFocused, Boolean(errorMessage))

  return (
    <View className="gap-1">
      <View className="flex-row justify-between">
        <AppText variant="caption" tone="muted">
          {label}
        </AppText>
        {counter && (
          <AppText variant="caption" tone="muted">
            {counter}
          </AppText>
        )}
      </View>
      <View className={`flex-row items-center gap-2 ${BOX_CLASSES[variant]} ${borderClass}`}>
        {prefix && (
          <AppText variant={variant === 'amount' ? 'title' : 'body'} tone="muted">
            {prefix}
          </AppText>
        )}
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          cursorColor={colors.primary.DEFAULT}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          className={`flex-1 ${INPUT_CLASSES[variant]}`}
          {...inputProps}
        />
        {trailing}
      </View>
      <FieldError message={errorMessage} />
    </View>
  )
}
