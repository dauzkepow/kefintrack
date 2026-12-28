/** Ikon tiap kategori (DESIGN bagian 2.4). */
import type { Icon } from 'phosphor-react-native'
// Diimpor per ikon: indeks paket memuat seluruh ikon ke dalam bundle.
import { CarIcon } from 'phosphor-react-native/src/icons/Car'
import { DotsThreeIcon } from 'phosphor-react-native/src/icons/DotsThree'
import { FirstAidIcon } from 'phosphor-react-native/src/icons/FirstAid'
import { ForkKnifeIcon } from 'phosphor-react-native/src/icons/ForkKnife'
import { GiftIcon } from 'phosphor-react-native/src/icons/Gift'
import { MoneyIcon } from 'phosphor-react-native/src/icons/Money'
import { PercentIcon } from 'phosphor-react-native/src/icons/Percent'
import { ReceiptIcon } from 'phosphor-react-native/src/icons/Receipt'
import { ShoppingBagIcon } from 'phosphor-react-native/src/icons/ShoppingBag'
import { TagIcon } from 'phosphor-react-native/src/icons/Tag'

import type { DefaultCategoryName } from '@/constants/default-categories'
import type { Category } from '@/services/categories'

const SYSTEM_ICONS = { other: DotsThreeIcon, admin_fee: PercentIcon }

// Kategori bawaan tanpa penanda sistem hanya bisa dikenali dari namanya.
// `satisfies` menolak nama di luar daftar bawaan; tipe kuncinya tetap `string` karena
// nama buatan sendiri juga dicari di sini.
const ICONS_BY_NAME: Partial<Record<string, Icon>> = {
  'Makan dan minum': ForkKnifeIcon,
  Belanja: ShoppingBagIcon,
  Transportasi: CarIcon,
  Tagihan: ReceiptIcon,
  Kesehatan: FirstAidIcon,
  Gaji: MoneyIcon,
  Bonus: GiftIcon,
} satisfies Partial<Record<DefaultCategoryName, Icon>>

/**
 * Memilih ikon kategori.
 *
 * @param category nama dan penanda sistem kategori.
 * @returns ikon kategori; kategori buatan sendiri memakai `Tag`.
 */
export function getCategoryIcon({ name, systemKey }: Pick<Category, 'name' | 'systemKey'>): Icon {
  if (systemKey) return SYSTEM_ICONS[systemKey]
  return ICONS_BY_NAME[name] ?? TagIcon
}
