/** Area yang bisa diusap ke samping untuk mengganti periode (DESIGN L-04 urutan 4). */
import { useState, type ReactNode } from 'react'
import { PanResponder, View } from 'react-native'

import { getSwipeStep, isSwipeStart, type PeriodStep } from '@/features/beranda/period-selection'

/** Prop SwipeArea: isi dan aksi geser. */
type SwipeAreaProps = {
  onShift: (step: PeriodStep) => void
  children: ReactNode
}

/** Jarak usapan dalam dp. */
type Distance = { dx: number; dy: number }

/** Jarak sebelum usapan diambil alih: `pending` calonnya, `granted` yang dipakai. */
type CarriedDistance = { pending: Distance; granted: Distance }

/**
 * Membuat penanggap usap ganti periode.
 *
 * @param carried penyimpan jarak sebelum ambil alih; diubah selama gestur.
 * @param onShift dipanggil saat jari diangkat bila usapannya memenuhi syarat.
 * @returns PanResponder.
 */
function createSwipeResponder(carried: CarriedDistance, onShift: SwipeAreaProps['onShift']) {
  return PanResponder.create({
    // Versi "capture" supaya usapan yang dimulai di atas tombol tetap terbaca.
    onMoveShouldSetPanResponderCapture: (_event, { dx, dy }) => {
      if (!isSwipeStart(dx, dy)) return false
      carried.pending = { dx, dy }
      return true
    },
    // PanResponder mengembalikan `dx`/`dy` ke 0 saat ambil alih, jadi jarak awalnya disimpan.
    onPanResponderGrant: () => {
      carried.granted = carried.pending
    },
    onPanResponderRelease: (_event, { dx, dy, vx }) => {
      const { granted } = carried
      const step = getSwipeStep(granted.dx + dx, granted.dy + dy, vx)
      if (step !== null) onShift(step)
    },
  })
}

/**
 * Membungkus isi agar usapan mendatar mengganti periode; gulir tegak tetap milik isinya.
 * Usapan dari tepi layar tetap ditangani gestur kembali Android.
 *
 * @param props `onShift` dipanggil sekali saat jari diangkat; `children` isi area.
 * @returns tampilan yang memenuhi sisa ruang.
 */
export function SwipeArea({ onShift, children }: SwipeAreaProps) {
  // Disimpan di state agar tidak hilang bila render ulang terjadi di tengah usapan.
  const [carried] = useState<CarriedDistance>(() => ({
    pending: { dx: 0, dy: 0 },
    granted: { dx: 0, dy: 0 },
  }))
  const responder = createSwipeResponder(carried, onShift)

  return (
    <View testID="swipe-area" className="flex-1" {...responder.panHandlers}>
      {children}
    </View>
  )
}
