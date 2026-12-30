/** Teks antarmuka (microcopy) dari DESIGN. */
import type { ErrorCode } from '@/lib/errors'
import type { Source, TransactionType } from '@/lib/transaction-types'

/** Label menu bawah, dipakai juga sebagai judul layar. */
export const MENU_TEXT = {
  home: 'Beranda',
  transactions: 'Transaksi',
  ask: 'Tanya',
  settings: 'Pengaturan',
} as const

/** Teks tombol + dan sheet pilihannya (DESIGN L-06 dan bagian 9). */
export const ADD_TEXT = {
  add: 'Tambah',
  close: 'Tutup',
  type: 'Ketik',
  scan: 'Scan nota',
} as const

/** Pesan gagal Gemini yang sama untuk setiap aksi (DESIGN bagian 7); `OFFLINE` berbeda per aksi. */
export const GEMINI_ERROR_TEXT = {
  KEY_MISSING: 'API key belum diisi',
  KEY_INVALID: 'API key salah atau ditolak Gemini',
  QUOTA_EXCEEDED: 'Kuota Gemini habis. Coba lagi nanti.',
  TIMEOUT: 'Gemini tidak menjawab dalam 30 detik',
} satisfies Partial<Record<ErrorCode, string>>

/** Tombol menuju isian API key setelah key ditolak. */
export const CHECK_KEY_TEXT = 'Periksa API key'

/** Teks layar kamera scan nota (DESIGN L-10, bagian 6 dan 7). */
export const SCAN_TEXT = {
  title: ADD_TEXT.scan,
  hint: 'Pastikan total terlihat jelas',
  reading: 'Membaca nota...',
  cancel: 'Batal',
  permissionDenied: 'Izin kamera belum diberikan',
  openSettings: 'Buka pengaturan HP',
  failed: 'Gagal. Coba lagi.',
  retry: 'Coba lagi',
  back: 'Kembali',
  // Label pembaca layar untuk tombol tanpa teks (DESIGN bagian 9).
  capture: 'Potret',
  // Hasil scan (DESIGN L-07 dan bagian 7).
  check: 'Periksa dulu sebelum disimpan',
  unreadTotal: 'Total tidak terbaca. Isi sendiri atau foto ulang.',
  retake: 'Foto ulang',
  manual: 'Catat manual',
  fillKey: 'Isi di Pengaturan',
  checkKey: CHECK_KEY_TEXT,
  errors: {
    ...GEMINI_ERROR_TEXT,
    OFFLINE: 'Scan nota butuh internet',
  } as Partial<Record<ErrorCode, string>>,
} as const

/** Teks foto nota (DESIGN L-07, L-08, bagian 6 dan 9). */
export const PHOTO_TEXT = {
  // Label pembaca layar untuk foto dan tombol tutup layar penuh.
  label: 'Foto nota',
  close: ADD_TEXT.close,
  missing: 'Foto tidak ditemukan',
} as const

/** Sapaan kepala Beranda; hanya di sini teks menyapa dan beremoji (DESIGN D-1 dan L-04). */
export const GREETING_TEXT = {
  morning: 'Selamat pagi',
  midday: 'Selamat siang',
  afternoon: 'Selamat sore',
  evening: 'Selamat malam',
  full: (greeting: string, nickname: string) => `${greeting}, ${nickname} 👋`,
} as const

/** Teks kelompok "Profil" di Pengaturan (DESIGN L-14 dan bagian 7). */
export const PROFILE_TEXT = {
  group: 'Profil',
  nickname: 'Nama panggilan',
  saved: 'Nama disimpan',
} as const

/** Teks kelompok "Scan dan chatbot" di Pengaturan (DESIGN L-14 dan bagian 7). */
export const API_KEY_TEXT = {
  group: 'Scan dan chatbot',
  label: 'API key Gemini',
  saved: 'API key disimpan',
  // Label pembaca layar tombol mata (DESIGN bagian 9).
  show: 'Lihat API key',
  hide: 'Sembunyikan API key',
} as const

/** Teks "Tes API key" (DESIGN L-14, bagian 6 dan 7). */
export const API_KEY_TEST_TEXT = {
  button: 'Tes API key',
  testing: 'Mengetes...',
  success: 'API key berhasil dan bisa digunakan',
  retry: 'Coba lagi',
  checkKey: CHECK_KEY_TEXT,
  unknown: 'Gagal. Coba lagi.',
  errors: {
    ...GEMINI_ERROR_TEXT,
    OFFLINE: 'Tes butuh internet',
  } as Partial<Record<ErrorCode, string>>,
} as const

/** Teks ringkasan periode di Beranda (DESIGN L-04 dan bagian 9). */
export const HOME_TEXT = {
  periods: [
    { value: 'day', label: 'Harian' },
    { value: 'week', label: 'Mingguan' },
    { value: 'month', label: 'Bulanan' },
    { value: 'year', label: 'Tahunan' },
  ],
  previousPeriod: 'Periode sebelumnya',
  nextPeriod: 'Periode berikutnya',
  empty: 'Belum ada transaksi',
  otherCategories: 'Kategori lain',
} as const

/** Teks saat database gagal disiapkan (DESIGN bagian 6). */
export const DATABASE_TEXT = {
  readFailed: 'Data tidak bisa dibaca',
  retry: 'Coba lagi',
} as const

/** Teks form transaksi (DESIGN L-07, bagian 7, dan wujud visualnya). */
export const FORM_TEXT = {
  addTitle: 'Tambah transaksi',
  editTitle: 'Ubah transaksi',
  back: 'Kembali',
  amount: 'Nominal',
  currencyPrefix: 'Rp',
  category: 'Kategori',
  note: 'Keterangan',
  store: 'Toko',
  dateTime: 'Tanggal dan jam',
  addFee: 'Tambah biaya',
  fee: 'Biaya',
  save: 'Simpan',
  saving: 'Menyimpan...',
  saveFailed: 'Gagal menyimpan. Coba lagi.',
  saved: 'Transaksi disimpan',
  updated: 'Perubahan disimpan',
  discardTitle: 'Buang isian?',
  discard: 'Buang',
  keepEditing: 'Lanjut isi',
  duplicateTitle: 'Mungkin sudah tercatat',
  duplicateMessage: (type: string, amount: string) =>
    `Sudah ada ${type} ${amount} pada tanggal ini.`,
  saveAnyway: 'Tetap simpan',
  cancelSave: 'Batal',
} as const

/** Teks daftar transaksi (DESIGN L-05 dan bagian 6). */
export const TRANSACTION_LIST_TEXT = {
  empty: 'Belum ada transaksi',
  readFailed: 'Transaksi tidak bisa dibaca',
  feeIncluded: 'termasuk biaya',
} as const

/** Teks detail dan hapus transaksi (DESIGN L-08, bagian 6 dan 7; API.md bagian 2). */
export const DETAIL_TEXT = {
  title: 'Detail transaksi',
  source: 'Sumber',
  openFailed: 'Transaksi tidak bisa dibuka',
  edit: 'Ubah',
  delete: 'Hapus',
  deleteTitle: 'Hapus transaksi ini?',
  deletePhotoNotice: 'Foto notanya ikut terhapus.',
  cancel: 'Batal',
  deleteFailed: 'Gagal. Coba lagi.',
  deleted: 'Transaksi dihapus',
} as const

/** Teks kelola kategori (DESIGN L-09, bagian 6 dan 7). */
export const CATEGORY_TEXT = {
  settingsGroup: 'Catatan',
  title: 'Kelola kategori',
  manage: 'Kelola',
  add: 'Tambah kategori',
  editTitle: 'Ubah kategori',
  nameLabel: 'Nama kategori',
  edit: 'Ubah',
  delete: 'Hapus',
  deleteTitle: (name: string) => `Hapus kategori ${name}?`,
  deleteMessage: 'Transaksinya pindah ke Lainnya.',
  cancel: 'Batal',
  deleteFailed: 'Gagal. Coba lagi.',
  saved: 'Kategori disimpan',
  readFailed: 'Kategori tidak bisa dibaca',
} as const

/** Nama asal transaksi, mengikuti nama cara mencatatnya di DESIGN. */
export const SOURCE_TEXT: Record<Source, string> = {
  manual: 'Ketik',
  scan: 'Scan nota',
  notification: "Notifikasi Livin'",
}

/** Nama jenis transaksi. */
export const TYPE_TEXT: Record<TransactionType, string> = {
  expense: 'Pengeluaran',
  income: 'Pemasukan',
  transfer: 'Pindah uang',
}

/** Teks kesalahan isian menurut kode error (API.md bagian 2). */
export const FIELD_ERROR_TEXT: Partial<Record<ErrorCode, string>> = {
  AMOUNT_REQUIRED: 'Nominal wajib diisi',
  DATE_IN_FUTURE: 'Tanggal tidak boleh lebih dari waktu sekarang',
  CATEGORY_NAME_REQUIRED: 'Nama kategori wajib diisi',
  CATEGORY_NAME_TAKEN: 'Nama ini sudah dipakai',
  NICKNAME_REQUIRED: 'Nama panggilan wajib diisi',
  KEY_MISSING: GEMINI_ERROR_TEXT.KEY_MISSING,
  KEY_INVALID: GEMINI_ERROR_TEXT.KEY_INVALID,
}

/** Kata dan singkatan untuk menulis tanggal (DESIGN bagian 2.5). */
export const DATE_TEXT = {
  today: 'Hari ini',
  yesterday: 'Kemarin',
  weekdays: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],
  months: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
  fullMonths: [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ],
} as const

/** Teks biometrik di Pengaturan dan layar kunci (DESIGN L-02, L-03, L-14, bagian 6 dan 7). */
export const BIOMETRIC_TEXT = {
  group: 'Keamanan',
  label: 'Sidik jari atau wajah',
  unlock: 'Buka dengan sidik jari atau wajah',
  usePin: 'Pakai PIN',
  cancel: 'Batal',
  notRecognized: 'Sidik jari atau wajah tidak dikenali. Pakai PIN.',
  verifyFailed: 'Gagal. Coba lagi.',
  unavailable: {
    unsupported: 'HP ini tidak mendukung sidik jari atau wajah',
    not_enrolled: 'Daftarkan sidik jari atau wajah di pengaturan HP dulu',
    not_strong: 'Kunci wajah di HP ini kurang aman. Daftarkan sidik jari di pengaturan HP dulu',
  },
} as const

/** Teks layar PIN (DESIGN L-01, L-02, dan bagian 6, 7, 9). */
export const PIN_TEXT = {
  create: 'Buat PIN',
  repeat: 'Ulangi PIN',
  enter: 'Masukkan PIN',
  deleteDigit: 'Hapus angka',
  filledDigits: (count: number, total: number) => `${count} dari ${total} angka terisi`,
  mismatch: 'PIN tidak sama. Ulangi dari awal.',
  saving: 'Menyimpan PIN...',
  saveFailed: 'PIN gagal disimpan. Coba lagi.',
  saved: 'PIN disimpan',
  checking: 'Memeriksa...',
  wrong: 'PIN salah',
  held: (attempts: number, seconds: number) =>
    `Salah ${attempts} kali. Coba lagi dalam ${seconds} detik.`,
  failed: 'Gagal. Coba lagi.',
  // Layar saat data PIN hilang atau rusak (DESIGN "PIN tidak bisa dibaca").
  lostTitle: 'PIN tidak bisa dibaca',
  lostMessage:
    'Data tetap aman. Buat PIN baru untuk membuka aplikasi. Bila HP punya kunci layar, kamu diminta membukanya dulu.',
  lostCreate: 'Buat PIN baru',
  change: 'Ganti PIN',
  enterOld: 'Masukkan PIN lama',
  back: 'Kembali',
} as const

/** Teks layar Lupa PIN dan dua konfirmasi hapus data (DESIGN L-03, bagian 6 dan 7). */
export const FORGOT_PIN_TEXT = {
  link: 'Lupa PIN?',
  title: 'Lupa PIN',
  explanation:
    'PIN tidak bisa dilihat atau dikirim ulang. Untuk masuk lagi, semua data di HP harus dihapus.',
  erase: 'Hapus data',
  erasing: 'Menghapus data...',
  eraseFailed: 'Data gagal dihapus. Coba lagi.',
  eraseIncomplete: 'Data sudah dihapus, tetapi kunci belum bersih. Tekan "Hapus data" lagi.',
  cancel: 'Batal',
  confirmTitle: 'Hapus semua data?',
  confirmMessage: 'Semua transaksi dan foto di HP akan hilang.',
  confirmNext: 'Lanjut',
  finalTitle: 'Yakin hapus semua?',
  finalMessage: 'Ini tidak bisa dibatalkan.',
} as const
