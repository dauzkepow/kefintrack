/** Alamat layar detail dan form ubah, serta pembacaan id dari alamat. */
import { router } from 'expo-router'

/**
 * Membaca id transaksi dari parameter alamat, yang selalu berupa teks.
 *
 * @param param isi parameter `id`.
 * @returns id, atau 0 (tidak pernah dipakai database) bila bukan bilangan bulat positif.
 */
export function parseTransactionId(param: string): number {
  const id = Number(param)
  return Number.isInteger(id) && id > 0 ? id : 0
}

/**
 * Membuka detail transaksi. `navigate`, bukan `push`, agar ketuk ganda tidak menumpuk dua layar.
 *
 * @param id transaksi.
 * @returns tanpa nilai. Efek samping: navigasi.
 */
export function openTransactionDetail(id: number): void {
  router.navigate({ pathname: '/transaksi/[id]', params: { id } })
}

/**
 * Membuka form tambah. `navigate`, bukan `push`, agar ketuk ganda tidak menumpuk dua form.
 *
 * @returns tanpa nilai. Efek samping: navigasi.
 */
export function openTransactionForm(): void {
  router.navigate('/transaksi-form')
}

/**
 * Mengganti layar sekarang dengan form tambah, agar kembali tidak balik ke layar yang gagal.
 *
 * @returns tanpa nilai. Efek samping: navigasi.
 */
export function replaceWithTransactionForm(): void {
  router.replace('/transaksi-form')
}

/**
 * Membuka form ubah; ketuk ganda tidak menumpuk dua form.
 *
 * @param id transaksi.
 * @returns tanpa nilai. Efek samping: navigasi.
 */
export function openTransactionEditor(id: number): void {
  router.navigate({ pathname: '/transaksi-form', params: { id } })
}
