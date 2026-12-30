/** Kepala form hasil scan: foto kecil, ajakan memeriksa, dan "Foto ulang" (DESIGN L-07). */
import { useState } from 'react'
import { Image, View } from 'react-native'

import { AppText } from '@/components/app-text'
import { Button } from '@/components/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { FORM_TEXT, SCAN_TEXT } from '@/constants/texts'
import type { Receipt } from '@/lib/validate-receipt'

/** Hasil scan yang diteruskan ke form: foto sementara, isi nota, dan aksi memotret ulang. */
export type ScanResult = {
  photoUri: string
  receipt: Receipt
  onRetake: () => void
}

/** Prop ScanSummary: hasil scan, dan apakah isian sudah diubah sendiri. */
type ScanSummaryProps = ScanResult & {
  isEdited: boolean
}

/**
 * Menampilkan foto nota dan petunjuknya. "Foto ulang" hanya ada bila total tidak terbaca.
 *
 * @param props `photoUri` foto sementara; `receipt` isi nota; `onRetake` membuang foto dan form;
 *   `isEdited` memotret ulang perlu ditanyakan dulu karena isian akan hilang.
 * @returns bagian atas form beserta dialog "Buang isian?".
 */
export function ScanSummary({ photoUri, receipt, onRetake, isEdited }: ScanSummaryProps) {
  const [isConfirming, setIsConfirming] = useState(false)
  const isTotalUnread = receipt.amount === null

  return (
    <View className="gap-3">
      <View className="flex-row items-center gap-3">
        <Image
          accessibilityLabel={SCAN_TEXT.photo}
          source={{ uri: photoUri }}
          resizeMode="cover"
          className="h-thumbnail w-thumbnail rounded-2xl bg-surface-muted"
        />
        <View className="flex-1">
          <AppText accessibilityLiveRegion="polite">
            {isTotalUnread ? SCAN_TEXT.unreadTotal : SCAN_TEXT.check}
          </AppText>
        </View>
      </View>
      {isTotalUnread && (
        <Button
          label={SCAN_TEXT.retake}
          variant="secondary"
          onPress={() => (isEdited ? setIsConfirming(true) : onRetake())}
        />
      )}
      <ConfirmDialog
        isVisible={isConfirming}
        title={FORM_TEXT.discardTitle}
        dangerLabel={FORM_TEXT.discard}
        safeLabel={FORM_TEXT.keepEditing}
        onDanger={onRetake}
        onSafe={() => setIsConfirming(false)}
      />
    </View>
  )
}
