/** Kelompok "Keamanan" di Pengaturan (DESIGN L-14). */
import { CaretRightIcon } from 'phosphor-react-native/src/icons/CaretRight'
import { Pressable, Switch, View } from 'react-native'

import { AppText } from '@/components/app-text'
import { Button } from '@/components/button'
import { FieldError } from '@/components/field-error'
import colors from '@/constants/colors'
import { ICON_SIZE } from '@/constants/layout'
import { BIOMETRIC_TEXT, DATABASE_TEXT, PIN_TEXT } from '@/constants/texts'
import { openChangePin } from '@/features/kunci/open-change-pin'
import { useBiometricSetting } from '@/features/pengaturan/use-biometric-setting'

/**
 * Menampilkan saklar biometrik beserta alasan bila tidak bisa dipakai (F-03.5). Tanpa props.
 *
 * @returns baris saklar, atau pesan gagal baca dengan "Coba lagi".
 */
function BiometricRow() {
  const setting = useBiometricSetting()

  if (setting.isFailed) {
    return (
      <View className="gap-3">
        <FieldError message={DATABASE_TEXT.readFailed} />
        <Button label={DATABASE_TEXT.retry} variant="secondary" onPress={setting.reload} />
      </View>
    )
  }

  return (
    <View className="gap-1">
      <View className="min-h-button flex-row items-center justify-between gap-4">
        <View className="flex-1">
          <AppText>{BIOMETRIC_TEXT.label}</AppText>
          {setting.unavailableReason && (
            <AppText variant="caption" tone="muted">
              {BIOMETRIC_TEXT.unavailable[setting.unavailableReason]}
            </AppText>
          )}
        </View>
        <Switch
          accessibilityLabel={BIOMETRIC_TEXT.label}
          value={setting.isOn}
          disabled={setting.isDisabled}
          onValueChange={setting.toggle}
          trackColor={{ false: colors.disabled, true: colors.primary.DEFAULT }}
          thumbColor={colors.surface.DEFAULT}
        />
      </View>
      <FieldError message={setting.errorMessage} />
    </View>
  )
}

/**
 * Menampilkan judul kelompok dan kartu pengaturan kunci. Tanpa props.
 *
 * @returns kelompok "Keamanan".
 */
export function SecuritySection() {
  return (
    <View>
      <AppText variant="caption" tone="muted">
        {BIOMETRIC_TEXT.group}
      </AppText>
      <View className="mt-2 rounded-2xl bg-surface">
        <Pressable
          accessibilityRole="button"
          onPress={openChangePin}
          className="min-h-14 flex-row items-center justify-between rounded-t-2xl px-4 active:bg-surface-muted"
        >
          <AppText>{PIN_TEXT.change}</AppText>
          <CaretRightIcon size={ICON_SIZE.inline} color={colors.text.muted} />
        </Pressable>
        <View className="p-4">
          <BiometricRow />
        </View>
      </View>
    </View>
  )
}
