/** Teks bagian "Data uji" di Pengaturan; hanya tampil di varian dev. */

/** Hasil ukur baca: jumlah baris daftar dan lama tiap bacaan dalam milidetik. */
type ReadTimes = { rows: number; listMs: number; monthMs: number; yearMs: number }

/** Kalimat tombol, konfirmasi, dan hasil data uji. */
export const DEV_TEXT = {
  group: 'Data uji (khusus dev)',
  add: 'Tambah 10.000 data uji',
  addTitle: 'Tambah 10.000 data uji?',
  addMessage:
    'Data uji ditambahkan ke data yang sudah ada, bukan menggantinya. Kategori "Data uji" ikut dibuat.',
  adding: 'Menambahkan...',
  remove: 'Hapus data uji',
  removeTitle: 'Hapus semua data uji?',
  removeMessage:
    'Hanya transaksi buatan tombol data uji yang dihapus, termasuk yang sudah kamu ubah. Catatan yang kamu buat sendiri tetap ada.',
  removing: 'Menghapus...',
  measure: 'Ukur waktu baca',
  measuring: 'Mengukur...',
  cancel: 'Batal',
  added: (rows: number, ms: number) => `${rows} data uji ditambahkan dalam ${ms} ms`,
  removed: (rows: number, ms: number) => `${rows} data uji dihapus dalam ${ms} ms`,
  times: ({ rows, listMs, monthMs, yearMs }: ReadTimes) =>
    `Daftar (${rows} baris): ${listMs} ms\nBeranda bulan ini: ${monthMs} ms\nBeranda tahun ini: ${yearMs} ms`,
  failed: 'Gagal. Coba lagi.',
} as const
