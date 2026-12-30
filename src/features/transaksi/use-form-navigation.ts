/** Perilaku navigasi form: fokus nominal, tahan keluar bila ada isian, dan tutup. */
import { router, useNavigation } from 'expo-router'
import type { NativeStackNavigationProp } from 'expo-router/native-stack'
import { usePreventRemove } from 'expo-router/react-navigation'
import { useEffect, useRef, useState } from 'react'
import type { TextInput } from 'react-native'

/** Objek navigasi stack milik form, untuk mendengar transisi dan meneruskan aksi keluar. */
type StackNavigation = NativeStackNavigationProp<Record<string, undefined>>

/** Aksi navigasi yang ditahan sampai pengguna menjawab "Buang isian?". */
type PendingAction = Parameters<StackNavigation['dispatch']>[0]

/** Menutup layar ke layar asal; tautan langsung tidak punya layar asal, jadi ke Beranda. */
export function leaveScreen(): void {
  if (router.canGoBack()) router.back()
  else router.replace('/')
}

/** Kapan keyboard nominal dibuka sendiri. */
export type AmountFocusTime = 'transition' | 'mount' | 'never'

/**
 * Membuka keyboard nominal setelah perpindahan layar selesai. `autoFocus` tidak dipakai
 * karena sheet tombol + yang masih menutup bisa menggagalkan keyboard.
 *
 * @param when `transition` setelah layar selesai berpindah; `mount` bila form muncul tanpa
 *   perpindahan layar (hasil scan); `never` agar isian terlihat tanpa tertutup keyboard.
 * @returns rujukan untuk isian nominal. Efek samping: memfokuskan isian satu kali.
 */
export function useAmountFocus(when: AmountFocusTime = 'transition') {
  const navigation = useNavigation<StackNavigation>()
  const amountRef = useRef<TextInput>(null)

  useEffect(() => {
    if (when === 'never') return
    if (when === 'mount') {
      // Ditunda satu bingkai: fokus saat isian belum menempel tidak membuka keyboard.
      const frame = requestAnimationFrame(() => amountRef.current?.focus())
      return () => cancelAnimationFrame(frame)
    }
    const unsubscribe = navigation.addListener('transitionEnd', ({ data }) => {
      if (data.closing) return
      amountRef.current?.focus()
      unsubscribe()
    })
    return unsubscribe
  }, [navigation, when])

  return amountRef
}

/**
 * Menahan tombol kembali dan gestur selama ada isian, dan menutup form setelah tersimpan.
 *
 * @param isDirty ada isian yang belum disimpan.
 * @param isSaved transaksi sudah tersimpan.
 * @returns `isConfirming` dialog perlu tampil; `discard` buang isian dan keluar;
 *   `keepEditing` tetap di form. Efek samping: navigasi.
 */
export function useDiscardGuard(isDirty: boolean, isSaved: boolean) {
  const navigation = useNavigation<StackNavigation>()
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)

  usePreventRemove(isDirty && !isSaved, ({ data }) => setPendingAction(data.action))

  // Harus sesudah `usePreventRemove`, agar penahan sudah mati saat form ditutup.
  useEffect(() => {
    if (isSaved) leaveScreen()
  }, [isSaved])

  /** Meneruskan aksi keluar yang tadi ditahan. */
  const discard = () => {
    setPendingAction(null)
    if (pendingAction) navigation.dispatch(pendingAction)
  }

  return {
    isConfirming: pendingAction !== null,
    discard,
    keepEditing: () => setPendingAction(null),
  }
}
