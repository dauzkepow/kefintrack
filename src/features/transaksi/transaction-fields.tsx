/** Deretan isian form transaksi, berurutan sesuai DESIGN L-07. */
import type { Ref } from 'react'
import { View, type LayoutChangeEvent, type TextInput } from 'react-native'

import { Button } from '@/components/button'
import { SegmentedControl } from '@/components/segmented-control'
import { TextField } from '@/components/text-field'
import { FIELD_ERROR_TEXT, FORM_TEXT, TYPE_TEXT } from '@/constants/texts'
import { CategoryPicker } from '@/features/transaksi/category-picker'
import { DateTimeField } from '@/features/transaksi/date-time-field'
import type { FormValues } from '@/features/transaksi/form-values'
import type { ErrorCode } from '@/lib/errors'
import { formatThousands, toAmountDigits } from '@/lib/money'
import { TRANSACTION_TYPES } from '@/lib/transaction-types'
import { NOTE_MAX_LENGTH, STORE_MAX_LENGTH } from '@/lib/validate-transaction'

/** Hitungan huruf keterangan baru muncul setelah panjang ini. */
const NOTE_COUNTER_THRESHOLD = 160

const TYPE_OPTIONS = TRANSACTION_TYPES.map((value) => ({ value, label: TYPE_TEXT[value] }))

/** Prop bersama isian: isi form dan pengubahnya. */
type FieldProps = {
  values: FormValues
  update: (changes: Partial<FormValues>) => void
}

/** Prop TransactionFields: isi form, error, rujukan nominal, dan letak isian tanggal. */
type TransactionFieldsProps = FieldProps & {
  errorCode: ErrorCode | null
  amountRef: Ref<TextInput>
  onDateLayout: (event: LayoutChangeEvent) => void
}

/**
 * Isian biaya, tersembunyi di balik "Tambah biaya". Pemasukan tidak punya biaya.
 *
 * @param props `values` isi form; `update` pengubah.
 * @returns tombol, isian biaya, atau `null` untuk pemasukan.
 */
function FeeField({ values, update }: FieldProps) {
  if (values.type === 'income') return null
  if (!values.isFeeOpen) {
    return (
      <Button label={FORM_TEXT.addFee} variant="text" onPress={() => update({ isFeeOpen: true })} />
    )
  }

  return (
    <TextField
      label={FORM_TEXT.fee}
      prefix={FORM_TEXT.currencyPrefix}
      value={formatThousands(values.feeDigits)}
      onChangeText={(text) => update({ feeDigits: toAmountDigits(text, values.feeDigits) })}
      keyboardType="number-pad"
    />
  )
}

/**
 * Menampilkan semua isian form.
 *
 * @param props `values` isi form; `update` pengubah; `errorCode` untuk pesan di bawah isian
 *   yang salah; `amountRef` agar layar bisa membuka keyboard nominal; `onDateLayout`
 *   melaporkan letak isian tanggal agar layar bisa menggulir ke sana.
 * @returns isian berurutan.
 */
export function TransactionFields({
  values,
  update,
  errorCode,
  amountRef,
  onDateLayout,
}: TransactionFieldsProps) {
  const { type, note } = values
  /** Pesan untuk satu kode, hanya bila itu error yang sedang berlaku. */
  const messageFor = (code: ErrorCode) => (errorCode === code ? FIELD_ERROR_TEXT[code] : undefined)

  return (
    <>
      <SegmentedControl
        options={TYPE_OPTIONS}
        selected={type}
        // Kategori pengeluaran tidak berlaku untuk pemasukan, jadi kembali ke "Lainnya".
        onSelect={(next) => next !== type && update({ type: next, categoryId: undefined })}
      />
      <TextField
        ref={amountRef}
        label={FORM_TEXT.amount}
        variant="amount"
        prefix={FORM_TEXT.currencyPrefix}
        value={formatThousands(values.amountDigits)}
        onChangeText={(text) => update({ amountDigits: toAmountDigits(text, values.amountDigits) })}
        keyboardType="number-pad"
        errorMessage={messageFor('AMOUNT_REQUIRED')}
      />
      {type !== 'transfer' && (
        <CategoryPicker
          type={type}
          selectedId={values.categoryId}
          onSelect={(categoryId) => update({ categoryId })}
        />
      )}
      <TextField
        label={FORM_TEXT.note}
        value={note}
        onChangeText={(text) => update({ note: text })}
        maxLength={NOTE_MAX_LENGTH}
        counter={
          note.length > NOTE_COUNTER_THRESHOLD ? `${note.length}/${NOTE_MAX_LENGTH}` : undefined
        }
      />
      <TextField
        label={FORM_TEXT.store}
        value={values.store}
        onChangeText={(store) => update({ store })}
        maxLength={STORE_MAX_LENGTH}
      />
      <View testID="date-field" onLayout={onDateLayout}>
        <DateTimeField
          value={values.occurredAt}
          errorMessage={messageFor('DATE_IN_FUTURE')}
          onChange={(occurredAt) => update({ occurredAt })}
        />
      </View>
      <FeeField values={values} update={update} />
    </>
  )
}
