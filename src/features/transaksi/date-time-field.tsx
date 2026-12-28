/** Isian tanggal dan jam yang membuka pemilih bawaan Android. */
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import { useState } from 'react'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/app-text'
import { FieldError } from '@/components/field-error'
import { FORM_TEXT } from '@/constants/texts'
import { formatDate, formatTime, withDate, withTime } from '@/lib/date-time'

/** Prop DateTimeField: waktu terpilih, pesan error, dan aksi ubah. */
type DateTimeFieldProps = {
  value: number
  errorMessage?: string
  onChange: (value: number) => void
}

/**
 * Membuka pemilih tanggal lalu pemilih jam. Membatalkan pemilih jam tetap memakai tanggal
 * yang baru dipilih.
 *
 * @param value waktu sekarang di isian, epoch ms.
 * @param onChange dipanggil setiap pemilih dikonfirmasi.
 */
function openPickers(value: number, onChange: (value: number) => void): void {
  DateTimePickerAndroid.open({
    value: new Date(value),
    mode: 'date',
    onValueChange: (_event, pickedDate) => {
      const dated = withDate(value, pickedDate)
      onChange(dated)
      DateTimePickerAndroid.open({
        value: new Date(dated),
        mode: 'time',
        is24Hour: true,
        onValueChange: (_timeEvent, pickedTime) => onChange(withTime(dated, pickedTime)),
      })
    },
  })
}

/**
 * Menampilkan waktu transaksi, misalnya "Hari ini, 14.05"; ketuk untuk mengubah.
 *
 * @param props `value` epoch ms; `errorMessage`; `onChange` waktu baru.
 * @returns label, kotak isian, dan pesan error.
 */
export function DateTimeField({ value, errorMessage, onChange }: DateTimeFieldProps) {
  // Dibaca sekali saat form dibuka, karena render harus murni.
  const [now] = useState(() => Date.now())
  const text = `${formatDate(value, now)}, ${formatTime(value)}`

  return (
    <View className="gap-1">
      <AppText variant="caption" tone="muted">
        {FORM_TEXT.dateTime}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${FORM_TEXT.dateTime}: ${text}`}
        onPress={() => openPickers(value, onChange)}
        className={`min-h-button justify-center rounded-xl border bg-surface px-4 active:bg-surface-muted ${errorMessage ? 'border-danger' : 'border-border'}`}
      >
        <AppText>{text}</AppText>
      </Pressable>
      <FieldError message={errorMessage} />
    </View>
  )
}
