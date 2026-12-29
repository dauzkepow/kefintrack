/** Susunan bersama layar PIN: logo, judul, 6 titik, pesan, dan tombol angka. */
import { useState, type ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText } from '@/components/app-text'
import { FOOTER_GAP } from '@/constants/layout'
import { PIN_TEXT } from '@/constants/texts'
import { AppLogo } from '@/features/kunci/app-logo'
import { PinKeypad } from '@/features/kunci/pin-keypad'
import { PIN_LENGTH } from '@/lib/validate-pin'

/** Prop PinPadScreen: judul, pesan, status, dan penerima PIN lengkap. */
type PinPadScreenProps = {
  title: string
  message?: string
  isError?: boolean
  isDisabled: boolean
  onBiometric?: () => void
  header?: ReactNode
  footer?: ReactNode
  onComplete: (pin: string) => Promise<void> | void
}

/** Prop PinDots: jumlah angka yang sudah diisi. */
type PinDotsProps = {
  filledCount: number
}

/**
 * Enam titik penanda isian; angkanya tidak pernah ditampilkan.
 *
 * @param props `filledCount` titik terisi.
 * @returns deretan titik.
 */
function PinDots({ filledCount }: PinDotsProps) {
  return (
    <View
      accessible
      accessibilityLabel={PIN_TEXT.filledDigits(filledCount, PIN_LENGTH)}
      className="flex-row gap-4"
    >
      {Array.from({ length: PIN_LENGTH }, (_unused, i) => (
        <View
          key={i}
          className={`h-5 w-5 rounded-full border-2 ${i < filledCount ? 'border-primary bg-primary' : 'border-border'}`}
        />
      ))}
    </View>
  )
}

/**
 * Menampilkan isian PIN. PIN lengkap langsung dikirim, lalu titik dikosongkan setelah
 * selesai diproses. Bisa digulir untuk layar pendek dengan huruf besar.
 *
 * @param props `title`; `message` di bawah titik; `isError` pesan merah; `isDisabled`
 *   tombol angka mati; `onBiometric` menampilkan tombol sidik jari; `header` di atas logo;
 *   `footer` di bawah tombol angka; `onComplete` menerima PIN 6 angka.
 * @returns layar penuh.
 */
export function PinPadScreen(props: PinPadScreenProps) {
  const { title, message, isError = false, isDisabled, onBiometric, onComplete } = props
  const { header, footer } = props
  const insets = useSafeAreaInsets()
  const [pin, setPin] = useState('')
  const isFull = pin.length === PIN_LENGTH

  /** Menambah satu angka, dan mengirim PIN begitu lengkap. */
  const addDigit = async (digit: string) => {
    if (isFull) return
    const nextPin = pin + digit
    setPin(nextPin)
    if (nextPin.length < PIN_LENGTH) return
    await onComplete(nextPin)
    setPin('')
  }

  return (
    <ScrollView
      className="flex-1 bg-bg"
      contentContainerClassName="grow justify-between gap-6 px-4"
      contentContainerStyle={{
        paddingTop: insets.top + FOOTER_GAP,
        paddingBottom: insets.bottom + FOOTER_GAP,
      }}
    >
      {header}
      <View className="flex-1 items-center justify-center gap-4">
        <AppLogo />
        <AppText variant="title" accessibilityRole="header">
          {title}
        </AppText>
        <PinDots filledCount={pin.length} />
        {/* Tinggi tetap agar tombol angka tidak bergeser saat pesan muncul. */}
        <View accessibilityLiveRegion="polite" className="min-h-12 justify-center">
          <AppText tone={isError ? 'danger' : 'muted'}>{message}</AppText>
        </View>
      </View>
      <PinKeypad
        isDisabled={isDisabled || isFull}
        onDigit={addDigit}
        onBiometric={onBiometric}
        onDelete={() => setPin((current) => current.slice(0, -1))}
      />
      {footer}
    </ScrollView>
  )
}
