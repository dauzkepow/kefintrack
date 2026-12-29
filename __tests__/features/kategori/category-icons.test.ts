/** Test pemilihan ikon kategori. */
import { DotsThreeIcon } from 'phosphor-react-native/src/icons/DotsThree'
import { PercentIcon } from 'phosphor-react-native/src/icons/Percent'
import { ShoppingBagIcon } from 'phosphor-react-native/src/icons/ShoppingBag'
import { TagIcon } from 'phosphor-react-native/src/icons/Tag'

import { getCategoryIcon } from '@/features/transaksi/category-icons'

it('memilih ikon dari penanda, bukan dari nama', () => {
  expect(getCategoryIcon({ systemKey: null, iconKey: 'shopping' })).toBe(ShoppingBagIcon)
  expect(getCategoryIcon({ systemKey: 'other', iconKey: null })).toBe(DotsThreeIcon)
  expect(getCategoryIcon({ systemKey: 'admin_fee', iconKey: null })).toBe(PercentIcon)
  expect(getCategoryIcon({ systemKey: null, iconKey: null })).toBe(TagIcon)
})

it.each(['constructor', 'toString', '__proto__'])('jatuh ke Tag untuk penanda "%s"', (key) => {
  expect(getCategoryIcon({ systemKey: null, iconKey: key as never })).toBe(TagIcon)
  expect(getCategoryIcon({ systemKey: key as never, iconKey: null })).toBe(TagIcon)
})
