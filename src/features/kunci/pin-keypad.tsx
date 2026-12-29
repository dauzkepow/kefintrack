/** Tombol angka PIN (DESIGN L-01): tidak memakai keyboard HP. */
import { BackspaceIcon } from 'phosphor-react-native/src/icons/Backspace'
import { FingerprintIcon } from 'phosphor-react-native/src/icons/Fingerprint'
import type { ReactNode } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/app-text'
import { PressableScale } from '@/components/pressable-scale'
import colors from '@/constants/colors'
import { ICON_SIZE } from '@/constants/layout'
import { BIOMETRIC_TEXT, PIN_TEXT } from '@/constants/texts'

const DIGIT_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
]

/** Prop PinKeypad: status nonaktif dan aksi tombol. */
type PinKeypadProps = {
  isDisabled: boolean
  onDigit: (digit: string) => void
  onDelete: () => void
  onBiometric?: () => void
}

/** Prop KeypadKey: label pembaca layar, status, aksi, dan isi tombol. */
type KeypadKeyProps = {
  label: string
  isDisabled: boolean
  onPress: () => void
  children: ReactNode
}

/**
 * Satu tombol 72x64.
 *
 * @param props `label`; `isDisabled`; `onPress`; `children` angka atau ikon.
 * @returns tombol.
 */
function KeypadKey({ label, isDisabled, onPress, children }: KeypadKeyProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled }}
      disabled={isDisabled}
      onPress={onPress}
      getClassName={(isPressed) => {
        const background = isPressed ? 'bg-primary-soft' : 'bg-surface'
        return `h-16 w-pin-key items-center justify-center rounded-full ${isDisabled ? 'bg-disabled' : background}`
      }}
    >
      {() => children}
    </PressableScale>
  )
}

/**
 * Menampilkan angka 0-9 dan tombol hapus.
 *
 * @param props `isDisabled` semua tombol menolak ketukan; `onDigit`; `onDelete`;
 *   `onBiometric` bila diisi menampilkan tombol sidik jari di kiri bawah.
 * @returns empat baris tombol.
 */
export function PinKeypad({ isDisabled, onDigit, onDelete, onBiometric }: PinKeypadProps) {
  /** Membuat tombol satu angka. */
  const renderDigit = (digit: string) => (
    <KeypadKey key={digit} label={digit} isDisabled={isDisabled} onPress={() => onDigit(digit)}>
      <AppText variant="title" tone={isDisabled ? 'muted' : 'default'}>
        {digit}
      </AppText>
    </KeypadKey>
  )

  return (
    <View className="gap-2">
      {DIGIT_ROWS.map((row) => (
        <View key={row[0]} className="flex-row justify-center gap-6">
          {row.map(renderDigit)}
        </View>
      ))}
      <View className="flex-row justify-center gap-6">
        {onBiometric ? (
          <KeypadKey label={BIOMETRIC_TEXT.unlock} isDisabled={isDisabled} onPress={onBiometric}>
            <FingerprintIcon size={ICON_SIZE.button} color={colors.text.DEFAULT} />
          </KeypadKey>
        ) : (
          // Ruang kosong agar 0 tepat di tengah.
          <View className="w-pin-key" />
        )}
        {renderDigit('0')}
        <KeypadKey label={PIN_TEXT.deleteDigit} isDisabled={isDisabled} onPress={onDelete}>
          <BackspaceIcon size={ICON_SIZE.button} color={colors.text.DEFAULT} />
        </KeypadKey>
      </View>
    </View>
  )
}
