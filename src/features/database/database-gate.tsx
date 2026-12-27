/** Gerbang database: isi aplikasi baru dirender setelah database siap. */
import { ArrowClockwise } from 'phosphor-react-native'
import type { ReactNode } from 'react'
import { View } from 'react-native'

import { ErrorState } from '@/components/error-state'
import { DATABASE_TEXT } from '@/constants/texts'
import { useDatabaseSetup } from '@/features/database/use-database-setup'

/** Prop DatabaseGate: isi aplikasi yang membutuhkan database. */
type DatabaseGateProps = {
  children: ReactNode
}

/**
 * Menahan isi aplikasi selama migrasi berjalan, dan menampilkan layar gagal bila
 * migrasi gagal. Data tidak pernah dihapus di sini.
 *
 * @param props `children` isi aplikasi.
 * @returns isi aplikasi, layar kosong berlatar `bg`, atau layar gagal.
 */
export function DatabaseGate({ children }: DatabaseGateProps) {
  const { status, retry } = useDatabaseSetup()

  if (status === 'ready') return children
  // Migrasi hanya sekejap, jadi cukup latar kosong tanpa kerangka (DESIGN bagian 6).
  if (status === 'preparing') return <View className="flex-1 bg-bg" />

  return (
    <ErrorState
      title={DATABASE_TEXT.readFailed}
      actionLabel={DATABASE_TEXT.retry}
      actionIcon={ArrowClockwise}
      onAction={retry}
    />
  )
}
