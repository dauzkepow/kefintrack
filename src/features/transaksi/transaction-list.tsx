/** Isi layar Transaksi: daftar per hari beserta keadaan memuat, kosong, dan gagal (L-05). */
import { router } from 'expo-router'
import { ArrowClockwiseIcon } from 'phosphor-react-native/src/icons/ArrowClockwise'
import { ListBulletsIcon } from 'phosphor-react-native/src/icons/ListBullets'
import { PlusIcon } from 'phosphor-react-native/src/icons/Plus'
import { WarningCircleIcon } from 'phosphor-react-native/src/icons/WarningCircle'
import { useState } from 'react'
import { SectionList } from 'react-native'

import { AppText } from '@/components/app-text'
import { StateMessage } from '@/components/state-message'
import colors from '@/constants/colors'
import { ADD_TEXT, DATABASE_TEXT, TRANSACTION_LIST_TEXT } from '@/constants/texts'
import { groupByDay } from '@/features/transaksi/group-by-day'
import { openTransactionDetail } from '@/features/transaksi/open-transaction'
import { TransactionRow } from '@/features/transaksi/transaction-row'
import { TransactionSkeleton } from '@/features/transaksi/transaction-skeleton'
import { useNow } from '@/features/transaksi/use-now'
import { useTransactionList } from '@/features/transaksi/use-transaction-list'

// Lewat `style`, karena `className` akan menimpa gaya token milik AppText.
const DAY_TITLE_SPACING = { paddingTop: 16, paddingBottom: 8 }

/** Prop TransactionListContent: permintaan membaca ulang. */
type TransactionListContentProps = {
  onRetry: () => void
}

/**
 * Menampilkan satu dari empat keadaan daftar.
 *
 * @param props `onRetry` dipanggil saat "Coba lagi".
 * @returns kerangka, pesan gagal, pesan kosong, atau daftar. Efek samping: "Tambah"
 *   membuka form transaksi; mengetuk baris membuka detailnya.
 */
function TransactionListContent({ onRetry }: TransactionListContentProps) {
  const { items, isLoaded, isFailed } = useTransactionList()
  const now = useNow()

  if (isFailed) {
    return (
      <StateMessage
        icon={WarningCircleIcon}
        iconColor={colors.danger.DEFAULT}
        title={TRANSACTION_LIST_TEXT.readFailed}
        actionLabel={DATABASE_TEXT.retry}
        actionIcon={ArrowClockwiseIcon}
        onAction={onRetry}
      />
    )
  }
  if (!isLoaded) return <TransactionSkeleton />
  if (items.length === 0) {
    return (
      <StateMessage
        icon={ListBulletsIcon}
        iconColor={colors.text.muted}
        title={TRANSACTION_LIST_TEXT.empty}
        actionLabel={ADD_TEXT.add}
        actionIcon={PlusIcon}
        onAction={() => router.push('/transaksi-form')}
      />
    )
  }

  return (
    <SectionList
      sections={groupByDay(items, now)}
      keyExtractor={(item) => String(item.id)}
      stickySectionHeadersEnabled={false}
      contentContainerClassName="pb-4"
      renderSectionHeader={({ section }) => (
        <AppText
          variant="caption"
          tone="muted"
          accessibilityRole="header"
          style={DAY_TITLE_SPACING}
        >
          {section.title}
        </AppText>
      )}
      renderItem={({ item, index, section }) => (
        <TransactionRow
          transaction={item}
          isFirst={index === 0}
          isLast={index === section.data.length - 1}
          onPress={() => openTransactionDetail(item.id)}
        />
      )}
    />
  )
}

/**
 * Menampilkan daftar transaksi. Tanpa props.
 *
 * @returns daftar atau keadaannya.
 */
export function TransactionList() {
  const [attempt, setAttempt] = useState(0)

  // `key` memasang ulang isinya, satu-satunya cara mengosongkan error `useLiveQuery`.
  return (
    <TransactionListContent key={attempt} onRetry={() => setAttempt((previous) => previous + 1)} />
  )
}
