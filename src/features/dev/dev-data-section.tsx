/** Kelompok "Data uji" di Pengaturan, hanya untuk varian dev (task 16). */
import { useState } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/app-text'
import { Button } from '@/components/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { DEV_TEXT } from '@/constants/dev-texts'
import { useDevData } from '@/features/dev/use-dev-data'
import { isDevVariant } from '@/services/dev-data'

/** Isi konfirmasi untuk aksi yang mengubah data. */
const CONFIRMATIONS = {
  add: { title: DEV_TEXT.addTitle, message: DEV_TEXT.addMessage, label: DEV_TEXT.add },
  remove: { title: DEV_TEXT.removeTitle, message: DEV_TEXT.removeMessage, label: DEV_TEXT.remove },
}

/**
 * Menampilkan tombol tambah, hapus, dan ukur, beserta konfirmasi dan hasilnya. Tanpa props.
 *
 * @returns kelompok "Data uji", atau tidak ada apa pun di luar varian dev.
 */
export function DevDataSection() {
  const { running, message, run } = useDevData()
  const [asked, setAsked] = useState<keyof typeof CONFIRMATIONS>()
  if (!isDevVariant()) return null

  const confirmation = asked && CONFIRMATIONS[asked]

  return (
    <View>
      <AppText variant="caption" tone="muted">
        {DEV_TEXT.group}
      </AppText>
      <View className="mt-2 gap-3 rounded-2xl bg-surface p-4">
        <Button
          label={running === 'add' ? DEV_TEXT.adding : DEV_TEXT.add}
          isLoading={running === 'add'}
          onPress={() => setAsked('add')}
        />
        <Button
          label={running === 'measure' ? DEV_TEXT.measuring : DEV_TEXT.measure}
          variant="secondary"
          isLoading={running === 'measure'}
          onPress={() => run('measure')}
        />
        <Button
          label={running === 'remove' ? DEV_TEXT.removing : DEV_TEXT.remove}
          variant="dangerText"
          isLoading={running === 'remove'}
          onPress={() => setAsked('remove')}
        />
        {message && <AppText accessibilityLiveRegion="polite">{message}</AppText>}
      </View>
      <ConfirmDialog
        isVisible={confirmation !== undefined}
        title={confirmation?.title ?? ''}
        message={confirmation?.message}
        confirmLabel={confirmation?.label ?? ''}
        safeLabel={DEV_TEXT.cancel}
        onConfirm={() => {
          setAsked(undefined)
          if (asked) run(asked)
        }}
        onSafe={() => setAsked(undefined)}
      />
    </View>
  )
}
