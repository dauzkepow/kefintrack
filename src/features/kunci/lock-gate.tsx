/**
 * Gerbang kunci di atas seluruh layar (ARCHITECTURE bagian 5).
 *
 * Sebelum PIN pertama benar, isi aplikasi tidak dirender. Sesudahnya isi tetap hidup agar
 * isian form tidak hilang, dan kunci menutupinya dengan `Modal`: lapisan biasa akan berada
 * di bawah sheet dan dialog yang sedang terbuka.
 */
import { ArrowClockwiseIcon } from 'phosphor-react-native/src/icons/ArrowClockwise'
import type { ReactNode } from 'react'
import { BackHandler, Modal, View } from 'react-native'

import { CoveredContext } from '@/components/covered-context'
import { ErrorState } from '@/components/error-state'
import { DATABASE_TEXT } from '@/constants/texts'
import { CreatePinScreen } from '@/features/kunci/create-pin-screen'
import { LockBackContext, useLockBackTarget } from '@/features/kunci/lock-back'
import { LostPinScreen } from '@/features/kunci/lost-pin-screen'
import { UnlockScreen } from '@/features/kunci/unlock-screen'
import { useLockGate } from '@/features/kunci/use-lock-gate'

/** Prop LockGate: isi aplikasi yang dilindungi. */
type LockGateProps = {
  children: ReactNode
}

/** Prop LockContent: keadaan dan aksi gerbang. */
type LockContentProps = {
  gate: ReturnType<typeof useLockGate>
}

/**
 * Memilih layar penutup menurut tahap gerbang.
 *
 * @param props `gate` hasil `useLockGate`.
 * @returns layar PIN, layar gagal, atau latar kosong (memuat, atau menutupi selama di belakang).
 */
function LockContent({ gate }: LockContentProps) {
  switch (gate.phase) {
    case 'create':
    case 'reset':
    case 'recover':
      return <CreatePinScreen onCreated={gate.open} />
    case 'locked':
      return (
        <UnlockScreen
          onUnlock={gate.open}
          onPinLost={gate.markLost}
          onPinReset={gate.resetPin}
          onErased={gate.restart}
        />
      )
    case 'lost':
      return <LostPinScreen onCreate={gate.startNewPin} onRetry={gate.retry} />
    case 'failed':
      return (
        <ErrorState
          title={DATABASE_TEXT.readFailed}
          actionLabel={DATABASE_TEXT.retry}
          actionIcon={ArrowClockwiseIcon}
          onAction={gate.retry}
        />
      )
    default:
      return <View className="flex-1 bg-bg" />
  }
}

/**
 * Menahan isi aplikasi sampai PIN benar, dan menutupinya lagi saat terkunci atau di
 * belakang. Tombol kembali pada kunci tidak membuka aplikasi: dari Lupa PIN kembali ke layar
 * PIN, selain itu menaruh aplikasi di belakang.
 *
 * @param props `children` isi aplikasi.
 * @returns layar kunci, atau isi aplikasi dengan penutup bila perlu.
 */
export function LockGate({ children }: LockGateProps) {
  const gate = useLockGate()
  const back = useLockBackTarget()
  const isCovered = gate.isAway || gate.phase !== 'unlocked'

  if (!gate.hasOpened) return <LockContent gate={gate} />

  return (
    <View className="flex-1">
      <View
        className="flex-1"
        importantForAccessibility={isCovered ? 'no-hide-descendants' : 'auto'}
      >
        <CoveredContext.Provider value={isCovered}>{children}</CoveredContext.Provider>
      </View>
      {/* Dipasang hanya saat perlu, agar menjadi jendela teratas. */}
      {isCovered && (
        <Modal
          statusBarTranslucent
          navigationBarTranslucent
          animationType="none"
          onRequestClose={() => {
            if (!back.goBack()) BackHandler.exitApp()
          }}
        >
          <LockBackContext.Provider value={back.register}>
            <LockContent gate={gate} />
          </LockBackContext.Provider>
        </Modal>
      )}
    </View>
  )
}
