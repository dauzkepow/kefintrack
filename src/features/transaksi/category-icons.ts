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

import type { CategoryIconKey, CategorySystemKey } from '@/lib/category-types'
import type { Category } from '@/services/categories'

const SYSTEM_ICONS: Record<CategorySystemKey, Icon> = {
  other: DotsThreeIcon,
  admin_fee: PercentIcon,
}

// Lewat penanda, bukan nama, agar ikon kategori bawaan tidak hilang saat diganti nama.
const DEFAULT_ICONS: Record<CategoryIconKey, Icon> = {
  food: ForkKnifeIcon,
  shopping: ShoppingBagIcon,
  transport: CarIcon,
  bills: ReceiptIcon,
  health: FirstAidIcon,
  salary: MoneyIcon,
  bonus: GiftIcon,
}

/**
 * Memilih ikon kategori.
 *
 * @param category penanda sistem dan penanda ikon kategori.
 * @returns ikon kategori; kategori buatan sendiri atau penanda tak dikenal memakai `Tag`.
 */
export function getCategoryIcon({
  systemKey,
  iconKey,
}: Pick<Category, 'systemKey' | 'iconKey'>): Icon {
  // `hasOwn` agar nilai seperti "constructor" tidak mengambil isi bawaan objek.
  if (systemKey && Object.hasOwn(SYSTEM_ICONS, systemKey)) return SYSTEM_ICONS[systemKey]
  if (iconKey && Object.hasOwn(DEFAULT_ICONS, iconKey)) return DEFAULT_ICONS[iconKey]
  return TagIcon
}
