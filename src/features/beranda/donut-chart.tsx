/** Grafik donat dengan total di tengah (DESIGN L-04 urutan 6). */
import { useEffect, useState } from 'react'
import { Animated, View } from 'react-native'
import Svg, { Circle, G } from 'react-native-svg'

import { AppText } from '@/components/app-text'
import { useReduceMotion } from '@/components/use-reduce-motion'
import colors from '@/constants/colors'
import { CHART_DRAW_DURATION, DONUT_SIZE, DONUT_THICKNESS } from '@/constants/layout'
import { toArcs, type ChartSlice } from '@/features/beranda/chart-slices'
import { TABULAR_NUMBERS } from '@/features/transaksi/direction-looks'

const CENTER = DONUT_SIZE / 2
const RADIUS = (DONUT_SIZE - DONUT_THICKNESS) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
// Sedikit lebih tebal agar tepi irisan di bawahnya tidak mengintip selama digambar.
const COVER_THICKNESS = DONUT_THICKNESS + 2
// Busur SVG mulai di arah jam 3; diputar agar mulai di atas.
const START_AT_TOP = `rotate(-90 ${CENTER} ${CENTER})`

const AnimatedCircle = Animated.createAnimatedComponent(Circle)

/** Prop Ring: warna busur dan sifat garis lainnya. */
type RingProps = {
  color: string
  testID: string
  dashes?: number[]
  offset?: number
}

/**
 * Menggambar satu cincin atau sebagian busurnya.
 *
 * @param props `color` warna; `testID` penanda test; `dashes` dan `offset` panjang dan titik
 *   mulai busur, tanpa keduanya cincin penuh.
 * @returns lingkaran SVG.
 */
function Ring({ color, testID, dashes, offset }: RingProps) {
  return (
    <Circle
      testID={testID}
      cx={CENTER}
      cy={CENTER}
      r={RADIUS}
      fill="none"
      stroke={color}
      strokeWidth={DONUT_THICKNESS}
      strokeDasharray={dashes}
      strokeDashoffset={offset}
    />
  )
}

/**
 * Menutup cincin dengan warna latar lalu membukanya searah jarum jam, sekali per
 * pemasangan. Tanpa props.
 *
 * @returns penutup beranimasi, atau `null` bila "Kurangi animasi" aktif. Efek samping:
 *   menjalankan animasi.
 */
function DrawingCover() {
  const [progress] = useState(() => new Animated.Value(0))
  const isMotionReduced = useReduceMotion()

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: CHART_DRAW_DURATION,
      // Properti SVG tidak bisa digerakkan oleh penggerak native.
      useNativeDriver: false,
    }).start()
  }, [progress])

  if (isMotionReduced) return null

  return (
    <AnimatedCircle
      testID="donut-cover"
      cx={CENTER}
      cy={CENTER}
      r={RADIUS}
      fill="none"
      stroke={colors.bg}
      strokeWidth={COVER_THICKNESS}
      strokeDasharray={[CIRCUMFERENCE, CIRCUMFERENCE]}
      strokeDashoffset={progress.interpolate({
        inputRange: [0, 1],
        outputRange: [0, -CIRCUMFERENCE],
      })}
    />
  )
}

/** Prop DonutSlices: irisan yang digambar. */
type DonutSlicesProps = {
  slices: ChartSlice[]
}

/**
 * Menggambar semua irisan; satu irisan digambar sebagai cincin penuh.
 *
 * @param props `slices` irisan berurutan, tidak kosong.
 * @returns kumpulan busur.
 */
function DonutSlices({ slices }: DonutSlicesProps) {
  const arcs = toArcs(slices, CIRCUMFERENCE)
  const isFull = slices.length === 1

  return slices.map(({ key, color }, index) => (
    <Ring
      key={key}
      testID="donut-slice"
      color={color}
      dashes={isFull ? undefined : [arcs[index].length, CIRCUMFERENCE - arcs[index].length]}
      offset={isFull ? undefined : -arcs[index].start}
    />
  ))
}

/** Prop DonutChart: irisan serta label dan jumlah di tengah. */
type DonutChartProps = {
  slices: ChartSlice[]
  label: string
  amount: string
}

/**
 * Menampilkan grafik bulat; tanpa irisan berupa lingkaran abu (F-02.4). Grafik digambar
 * ulang setiap datanya berubah.
 *
 * @param props `slices` irisan; `label` jenis uang; `amount` total yang sudah diformat.
 * @returns cincin dengan teks di tengah.
 */
export function DonutChart({ slices, label, amount }: DonutChartProps) {
  const signature = slices.map(({ key, total }) => `${key}:${total}`).join()

  return (
    <View className="self-center" style={{ width: DONUT_SIZE, height: DONUT_SIZE }}>
      <Svg width={DONUT_SIZE} height={DONUT_SIZE}>
        <G transform={START_AT_TOP}>
          {slices.length === 0 ? (
            <Ring testID="donut-empty" color={colors.disabled} />
          ) : (
            <>
              <DonutSlices slices={slices} />
              <DrawingCover key={signature} />
            </>
          )}
        </G>
      </Svg>
      <View
        testID="donut-center"
        accessible
        className="absolute inset-0 items-center justify-center"
        style={{ paddingHorizontal: DONUT_THICKNESS }}
      >
        <AppText variant="caption" tone="muted">
          {label}
        </AppText>
        <AppText variant="subtitle" numberOfLines={1} adjustsFontSizeToFit style={TABULAR_NUMBERS}>
          {amount}
        </AppText>
      </View>
    </View>
  )
}
