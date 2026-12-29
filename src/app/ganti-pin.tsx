/** Rute layar ganti PIN, dibuka dari Pengaturan. */
import { router } from 'expo-router'

import { ChangePinScreen } from '@/features/kunci/change-pin-screen'

/**
 * Menampilkan alur ganti PIN. Tanpa props.
 *
 * @returns layar ganti PIN.
 */
export default function ChangePinRoute() {
  /** Kembali ke layar asal; lewat tautan langsung tidak ada asal, jadi ke Beranda. */
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'))

  return <ChangePinScreen onClose={close} />
}
