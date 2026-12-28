/** Pilihan bersegmen (DESIGN bagian 5). */
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/app-text'

/** Prop SegmentedControl: daftar pilihan, yang aktif, dan aksi pilih. */
type SegmentedControlProps<Value extends string> = {
  options: readonly { value: Value; label: string }[]
  selected: Value
  onSelect: (value: Value) => void
}

/**
 * Menampilkan pilihan berjajar sama lebar; tepat satu aktif.
 *
 * @param props `options` pilihan berurutan; `selected` nilai aktif; `onSelect` dipanggil
 *   dengan nilai yang diketuk.
 * @returns deretan tombol.
 */
export function SegmentedControl<Value extends string>({
  options,
  selected,
  onSelect,
}: SegmentedControlProps<Value>) {
  return (
    <View className="flex-row gap-1">
      {options.map(({ value, label }) => {
        const isSelected = value === selected
        return (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityState={{ checked: isSelected }}
            onPress={() => onSelect(value)}
            className={`min-h-12 flex-1 items-center justify-center rounded-full px-1 ${isSelected ? 'bg-primary' : 'bg-surface-muted'}`}
          >
            {/* Huruf HP yang diperbesar di layar sempit: label mengecil, tidak dipotong. */}
            <AppText
              variant="caption"
              tone={isSelected ? 'onPrimary' : 'default'}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {label}
            </AppText>
          </Pressable>
        )
      })}
    </View>
  )
}
