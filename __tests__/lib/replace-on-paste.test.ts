/** Test penggantian key lama saat tempelan tersisip ke isian tersembunyi. */
import { replaceOnPaste } from '@/lib/replace-on-paste'

const OLD = 'AIzaLamaContohBukanKunci111'
const NEW = 'AIzaBaruContohBukanKunci222'

/** Menyisipkan `text` ke `OLD` pada `position`. */
const insert = (position: number, text: string) =>
  OLD.slice(0, position) + text + OLD.slice(position)

it.each([0, 1, 7, 13, OLD.length])('mengambil tempelan yang tersisip di posisi %i', (position) => {
  expect(replaceOnPaste(OLD, insert(position, NEW))).toBe(NEW)
})

it('tidak menebak bila posisi di tengah teks tidak bisa dipastikan', () => {
  const next = insert(1, 'IContohTempelanPanjangBanget')

  expect(replaceOnPaste(OLD, next)).toBe(next)
})

it.each([
  ['isian semula kosong', '', NEW],
  ['draf satu huruf diganti key utuh', 'A', NEW],
  ['draf awalan diganti key utuh', 'AIza', NEW],
  ['draf awalan dilengkapi sisanya', NEW.slice(0, 4), NEW],
  ['satu huruf diketik', OLD, `${OLD}x`],
  ['dihapus', OLD, OLD.slice(1)],
  ['diganti seluruhnya', OLD, NEW],
  ['diganti teks yang lebih panjang', OLD, `${NEW}${NEW}`],
  ['awalan pendek', OLD, `GEMINI_API_KEY=${OLD}`],
])('membiarkan apa adanya: %s', (_, previous, next) => {
  expect(replaceOnPaste(previous, next)).toBe(next)
})
