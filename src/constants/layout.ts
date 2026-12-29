/** Angka tata letak dan gerak yang dipakai lintas komponen (DESIGN bagian 2 dan 8). */

/** Batas pembesaran huruf mengikuti pengaturan HP. */
export const MAX_FONT_SCALE = 1.3

/** Ukuran ikon Phosphor dalam dp. */
export const ICON_SIZE = { inline: 20, button: 24, add: 32, state: 48 } as const

/** Sisi avatar di kepala Beranda dalam dp (DESIGN 2.6). */
export const AVATAR_SIZE = 48

/** Sisi logo di layar PIN dalam dp. */
export const LOGO_SIZE = 64

/** Lama gerak sheet dalam milidetik. */
export const SHEET_DURATION = { open: 220, close: 160 } as const

/** Lama gerak tekan tombol dalam milidetik. */
export const PRESS_DURATION = 100

/** Lama isi pudar-muncul saat periode diganti, dalam milidetik (DESIGN bagian 8). */
export const PERIOD_FADE_DURATION = 160

/** Garis tengah grafik bulat dalam dp. */
export const DONUT_SIZE = 200

/** Tebal cincin grafik bulat dalam dp. */
export const DONUT_THICKNESS = 24

/** Lama grafik bulat tergambar saat data berubah, dalam milidetik (DESIGN bagian 8). */
export const CHART_DRAW_DURATION = 300

/** Jarak usap ke samping (dp) yang dianggap permintaan ganti periode. */
export const PERIOD_SWIPE_DISTANCE = 48

/** Jarak mendatar (dp) saat usapan diambil alih dari isi; di bawahnya masih ketukan. */
export const PERIOD_SWIPE_CAPTURE_DISTANCE = 16

/** Kecepatan (dp per milidetik) jentikan yang mengganti periode walau jaraknya pendek. */
export const PERIOD_SWIPE_VELOCITY = 0.5

/** Skala tombol selama ditekan. */
export const PRESSED_SCALE = 0.97

/** Jarak usap ke bawah (dp) yang dianggap permintaan menutup sheet. */
export const SHEET_SWIPE_DISTANCE = 64

/** Kecepatan usap ke bawah yang menutup sheet walau jaraknya pendek. */
export const SHEET_SWIPE_VELOCITY = 0.5

/** Bayangan tombol + dan sheet; kartu lain tanpa bayangan. */
export const ELEVATION = 6

/** Lama getar halus setelah berhasil menyimpan, dalam milidetik. */
export const HAPTIC_DURATION = 20

/** Kerangka memuat baru tampil bila memuat lebih lama dari ini, dalam milidetik (DESIGN 6). */
export const SKELETON_DELAY = 300

/** Jumlah baris kerangka saat daftar transaksi dimuat. */
export const SKELETON_ROW_COUNT = 5

/** Jarak tombol bawah layar dari garis gestur. */
export const FOOTER_GAP = 16

/** Lama toast tampil dalam milidetik. */
export const TOAST_DURATION = 3000

/** Ketukan secepat ini pada konfirmasi kedua dianggap sisa ketukan ganda, dalam milidetik. */
export const DOUBLE_TAP_GUARD_MS = 500

/** Jarak toast dari tepi bawah area aman, agar berada di atas menu bawah (64 dp + 16 dp). */
export const TOAST_BOTTOM_OFFSET = 80
