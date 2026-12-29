# Desain Kefintrack

Tanggal: 2026-12-23. Penyusun: Mity. Status: menunggu persetujuan Bos lewat Pull Request.

Wujud visual (9 layar utama dan design system, hanya bisa dibuka Bos): https://claude.ai/artifact/KXRqowRdMyrLJrESuMaMDS. Data di layar adalah contoh karangan. Jika berbeda dengan dokumen ini, dokumen ini yang berlaku.

## 0. Mohon dicek Bos (merge berarti setuju)

| No | Asumsi |
|---|---|
| D-1 | Sapaan "Selamat pagi, <nama> 👋" dan avatar kartun **hanya** di kepala Beranda. Semua teks lain tanpa sapaan dan tanpa emoji. |
| D-2 | `<nama>` adalah nama panggilan, awalnya "Bayu", bisa diubah di Pengaturan (PRD F-02.6 sampai F-02.8). Maksimal 20 karakter. |
| D-3 | Di kartu total, Pemasukan dan Pengeluaran ditumpuk (atas dan bawah) dengan ukuran sama, karena angka panjang tidak muat bila berjajar. |
| D-4 | Grafik bulat menampilkan Pengeluaran dulu; ada tombol untuk pindah ke Pemasukan. |
| D-5 | "Antrean menunggu dicek" dibuka lewat spanduk di Beranda dan Transaksi. Export dibuka lewat tombol "Export" di halaman Transaksi (atau lewat chatbot). |
| D-6 | Konsep logo huruf K dan gambar avatar di bagian 2.6. |

## 1. Arah visual

**Tenang, rapi, jelas.**

| Referensi | Yang diambil | Yang tidak diambil |
|---|---|---|
| `referensi_modern_uiux/referensi-1_modern.jpg` | Grafik bulat dengan daftar persentase, daftar transaksi (ikon kotak, nama, jumlah di kanan), tombol + di tengah menu bawah, sapaan dan avatar | Warna ungu, Send/Receive/Top Up, kartu bank |
| `referensi_modern_uiux/referensi-2_modern.jpg` | Warna biru, tombol lebar membulat, isian lega, latar terang, kartu total bergradasi tipis, gaya avatar kartun | Kartu bank, transfer, QR, bill pay, grafik batang, menu profil |

**Alasan:** Bos memakai aplikasi sering di luar ruangan dan dengan satu tangan. Karena itu latar terang, tulisan gelap dan besar, tombol utama di bawah dekat jempol.

**Ciri khas Kefintrack**
1. Kartu total biru adalah satu-satunya bidang bergradasi.
2. Uang selalu berangka sejajar (lebar tiap angka sama) dan tebal.
3. Arah uang selalu ditandai tiga hal sekaligus: tanda `+` / `−`, ikon panah, dan warna. Tidak mengandalkan warna saja.

## 2. Token desain

### 2.1 Warna

Nama token berdasarkan **fungsi**, supaya mode gelap nanti cukup mengganti nilainya. Mode gelap **tidak** dirancang sekarang. Komponen dilarang menulis kode hex langsung.

| Token | Hex | Dipakai untuk | Kontras |
|---|---|---|---|
| `bg` | `#F5F7FC` | latar layar (netral 1) | |
| `surface` | `#FFFFFF` | kartu, sheet, menu bawah (netral 0) | |
| `surface-muted` | `#EBEEF6` | chip tidak aktif, garis pemisah (netral 2) | |
| `scrim` | `#141A2E` 40% (warna `text`) | latar gelap di balik sheet | bukan untuk teks |
| `disabled` | `#C5CBDA` | latar tombol nonaktif (netral 3) | teks `text-muted` 4,23 (nonaktif dikecualikan WCAG) |
| `border` | `#7A8299` | garis tepi isian, ikon menu tidak aktif (netral 4) | 3,83 di putih (lolos untuk non-teks). Jangan untuk teks |
| `text-muted` | `#525A70` | teks pendukung (netral 5) | 6,87 di putih; 5,92 di `surface-muted` |
| `text` | `#141A2E` | teks utama (netral 6) | 17,26 di putih |
| `primary` | `#2F52E0` | tombol utama, tautan, tab aktif | putih di atasnya 6,17 |
| `primary-pressed` | `#2440B8` | saat ditekan | putih 8,40 |
| `primary-soft` | `#E4EAFF` | tombol kedua, chip aktif | teks `primary-pressed` 7,00 |
| `secondary` | `#0E7C9E` | aksen biru-hijau, warna grafik ke-2 | 4,78 di putih |
| `success` / `success-soft` | `#0F7A4A` / `#E3F5EC` | pemasukan, berhasil | 5,38 di putih; 4,75 di soft |
| `warning` / `warning-soft` | `#8A5300` / `#FFF1D6` | peringatan | 5,67 di soft |
| `danger` / `danger-soft` | `#B3261E` / `#FDE9E7` | pengeluaran, hapus, error | 6,54 di putih; 5,60 di soft |
| `hero-from` / `hero-to` | `#3B5BDB` / `#2440B8` | gradasi kartu total saja | putih 5,67 dan 8,40; `#E4EAFF` 4,73 dan 7,00 |

Pindah uang memakai `text-muted` (netral, bukan untung atau rugi).

**Warna grafik**, berurutan dari kategori terbesar: `#2F52E0`, `#0E7C9E`, `#C2410C`, `#B8336A`, `#0F7A4A`, `#8A6D00`. Kategori ke-7 dan seterusnya digabung menjadi irisan `#7A8299` berlabel "Kategori lain" di grafik; daftar rincian di bawahnya tetap menampilkan semuanya.

```js
// tailwind.config.js (bagian theme.extend)
colors: {
  bg: '#F5F7FC',
  surface: { DEFAULT: '#FFFFFF', muted: '#EBEEF6' },
  disabled: '#C5CBDA',
  border: '#7A8299',
  text: { DEFAULT: '#141A2E', muted: '#525A70' },
  primary: { DEFAULT: '#2F52E0', pressed: '#2440B8', soft: '#E4EAFF' },
  secondary: '#0E7C9E',
  success: { DEFAULT: '#0F7A4A', soft: '#E3F5EC' },
  warning: { DEFAULT: '#8A5300', soft: '#FFF1D6' },
  danger: { DEFAULT: '#B3261E', soft: '#FDE9E7' },
  hero: { from: '#3B5BDB', to: '#2440B8' },
  chart: { 1: '#2F52E0', 2: '#0E7C9E', 3: '#C2410C', 4: '#B8336A', 5: '#0F7A4A', 6: '#8A6D00', other: '#7A8299' },
},
fontSize: {
  caption: ['14px', '20px'],
  body: ['16px', '24px'],
  subtitle: ['18px', '26px'],
  title: ['22px', '30px'],
  amount: ['28px', '36px'],
  input: ['36px', '44px'],
},
```

### 2.2 Tipografi

Font **Plus Jakarta Sans** (gratis, dibundel di aplikasi agar jalan offline). Alasan: bentuknya bulat dan ramah seperti referensi-2, tetap jelas di bawah sinar matahari, dan dirancang untuk kota Jakarta.

| Token | Ukuran/baris | Tebal | Dipakai |
|---|---|---|---|
| `caption` | 14/20 | 500 | tanggal, keterangan kecil, label menu. Tidak ada teks di bawah 14 |
| `body` | 16/24 | 500 | teks biasa, isian, tombol (600) |
| `subtitle` | 18/26 | 600 | judul bagian |
| `title` | 22/30 | 700 | judul layar, sapaan |
| `amount` | 28/36 | 800 | total di kartu |
| `input` | 36/44 | 800 | isian Nominal dan titik PIN |

- Angka uang memakai `fontVariant: ['tabular-nums']` (Mbot memastikan berfungsi di HP).
- Angka panjang di kartu mengecil otomatis (`adjustsFontSizeToFit`), tidak dipotong.
- Ikut pengaturan ukuran huruf HP sampai maksimal 1,3 kali.
- NativeWind memilih tebal lewat nama font, jadi daftarkan kelas `font-medium`, `font-semibold`, `font-bold`, `font-extrabold` ke file font masing-masing.

### 2.3 Jarak, sudut, bayangan

- Jarak: kelipatan 4 (skala bawaan Tailwind). Tepi layar `px-4` (16). Antar bagian `gap-6` (24). Dalam kartu `p-4`. Antar isian `gap-4`.
- Sudut: `rounded-lg` 8 (ikon kategori, chip kecil), `rounded-xl` 12 (isian), `rounded-2xl` 16 (kartu), `rounded-3xl` 24 (kartu total dan atas sheet), `rounded-full` (tombol, chip, tombol +, avatar).
- Tinggi: tombol dan isian 52; baris daftar minimal 64; area sentuh minimal 48 (batas wajib 44).
- Bayangan: hanya untuk tombol + dan sheet (`elevation: 6`). Kartu biasa tanpa bayangan, cukup latar putih di atas `bg`.

### 2.4 Ikon

Satu set saja: **Phosphor** (`phosphor-react-native`). Gaya `regular`; `fill` hanya untuk menu aktif. Ukuran 20 (dalam teks), 24 (tombol dan menu), 32 (tombol +), 48 (keadaan kosong dan error).

| Kategori | Ikon | Kategori | Ikon |
|---|---|---|---|
| Makan dan minum | `ForkKnife` | Gaji | `Money` |
| Belanja | `ShoppingBag` | Bonus | `Gift` |
| Transportasi | `Car` | Lainnya | `DotsThree` |
| Tagihan | `Receipt` | Buatan sendiri | `Tag` |
| Kesehatan | `FirstAid` | Pindah uang | `ArrowsLeftRight` |
| Biaya admin | `Percent` | | |

Ikon kategori berada di kotak 40x40 `rounded-lg` berlatar `primary-soft`, ikon `primary-pressed`.

### 2.5 Format teks

- Uang: `Rp1.500.000`. Pemasukan `+Rp1.500.000`, pengeluaran `−Rp52.000`, pindah uang tanpa tanda.
- Tanggal di layar: "Hari ini", "Kemarin", atau "Sen, 21 Des 2026". Jam `14.05`.

### 2.6 Logo dan avatar (orisinal, tersimpan di aplikasi)

**Logo:** huruf K putih dari bentuk garis tebal di kotak biru bersudut bulat. Lengan atas K berujung panah naik kecil (catatan uang), lengan bawah polos. Ikon aplikasi memakai latar `#2F52E0`.

```svg
<svg viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg">
  <rect width="96" height="96" rx="24" fill="#2F52E0"/>
  <g fill="none" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" stroke-linejoin="round">
    <path d="M32 24v48"/>
    <path d="M32 52l30-28"/>
    <path d="M45 40l21 32"/>
    <path d="M50 24h12v12"/>
  </g>
</svg>
```

**Avatar** (48x48 di kepala Beranda): kartun datar, rambut pendek, kaus biru. Hanya hiasan, tidak bisa ditekan, tidak dibaca pembaca layar.

```svg
<svg viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg">
  <defs><clipPath id="bulat"><circle cx="48" cy="48" r="48"/></clipPath></defs>
  <g clip-path="url(#bulat)">
    <rect width="96" height="96" fill="#E4EAFF"/>
    <path d="M14 96c2-22 17-30 34-30s32 8 34 30z" fill="#2F52E0"/>
    <rect x="41" y="56" width="14" height="14" rx="6" fill="#D99A73"/>
    <circle cx="48" cy="42" r="22" fill="#EDB48C"/>
    <path d="M25 42c-3-19 10-28 24-28 15 0 25 10 22 28-4-10-9-13-14-15-8 7-20 9-32 15z" fill="#141A2E"/>
    <circle cx="40" cy="45" r="2.5" fill="#141A2E"/>
    <circle cx="56" cy="45" r="2.5" fill="#141A2E"/>
    <path d="M41 53q7 6 14 0" fill="none" stroke="#141A2E" stroke-width="2.5" stroke-linecap="round"/>
  </g>
</svg>
```

## 3. Daftar layar dan alur

| Kode | Layar | Fitur |
|---|---|---|
| L-01 | Buat PIN | F-03.1, F-03.8 |
| L-02 | Kunci | F-03.2 sampai F-03.4 |
| L-03 | Lupa PIN | F-03.6, F-03.7 |
| L-04 | Beranda | F-02 |
| L-05 | Transaksi | F-01.7, F-01.8 |
| L-06 | Pilihan tombol + | F-01, F-04 |
| L-07 | Form transaksi (tambah, ubah, hasil scan) | F-01, F-04.2 |
| L-08 | Detail transaksi dan foto | F-01.7, F-04.3 |
| L-09 | Kelola kategori | F-01.9, F-01.10 |
| L-10 | Kamera scan nota | F-04 |
| L-11 | Menunggu dicek (daftar) | F-05 |
| L-12 | Cek satu item | F-05.3 sampai F-05.8 |
| L-13 | Tanya (chatbot) | F-08 |
| L-14 | Pengaturan | F-03, F-04.8, F-05.6, F-06 |
| L-15 | Panduan baca notifikasi | F-05 |
| L-16 | Pulihkan | F-06.4 sampai F-06.6 |
| L-17 | Export | F-07 |

**Alur utama**
- Buka aplikasi: L-02 (atau L-01 pertama kali), lalu L-04.
- Catat ketik: tombol + → "Ketik" → L-07 → Simpan → kembali ke layar asal.
- Scan: tombol + → "Scan nota" → L-10 → memuat → L-07 berisi hasil → Simpan.
- Livin': notifikasi → buka kunci → L-11 → L-12 → Setujui atau Tolak.
- Ganti HP: L-01 → L-14 → hubungkan Google → L-16 → isi API key dan aktifkan akses notifikasi.

**Menu bawah:** Beranda, Transaksi, tombol + (tengah), Tanya, Pengaturan. Selalu berikon dan berlabel. Menu disembunyikan di layar form, kamera, dan kunci, serta saat keyboard terbuka.

## 4. Susunan layar

Urutan di tabel = urutan baca dari atas ke bawah. **Tebal** = aksi utama.

### L-01 Buat PIN
| Urutan | Isi |
|---|---|
| 1 | Logo K |
| 2 | Judul "Buat PIN" lalu "Ulangi PIN" |
| 3 | 6 titik PIN |
| 4 | **Tombol angka besar (72x64)** di paruh bawah, dengan tombol hapus |

PIN pindah langkah otomatis setelah 6 angka. Ganti PIN memakai layar sama, diawali "Masukkan PIN lama".

### L-02 Kunci
Logo, "Masukkan PIN", 6 titik, **tombol angka** (tombol sidik jari di kiri bawah bila aktif), tautan "Lupa PIN?". Tidak ada data, sapaan, atau avatar. Jendela biometrik bawaan HP muncul otomatis bila aktif.

### L-03 Lupa PIN
- Biometrik aktif: **"Buka dengan sidik jari atau wajah"**, lalu L-01. Di bawahnya tautan merah "Hapus data".
- Biometrik tidak aktif: penjelasan dan tombol merah **"Hapus data"**, dengan "Kembali" di atasnya. Penjelasan: "PIN tidak bisa dilihat atau dikirim ulang. Untuk masuk lagi, semua data di HP harus dihapus."
- Tombol Kembali HP di layar ini kembali ke L-02.

### PIN tidak bisa dibaca
Tampil bila PIN pernah dibuat tetapi datanya hilang atau rusak. Ikon gembok, judul "PIN tidak bisa dibaca", teks "Data tetap aman. Buat PIN baru untuk membuka aplikasi. Bila HP punya kunci layar, kamu diminta membukanya dulu." Tombol: "Coba lagi" (teks), lalu **"Buat PIN baru"**. "Buat PIN baru" memunculkan jendela biometrik atau kunci layar HP (judul "Buat PIN baru"); bila lolos, lanjut L-01. Gagal: "Gagal. Coba lagi."

### L-04 Beranda
| Urutan | Isi |
|---|---|
| 1 | Avatar + "Selamat pagi, <nama> 👋" (`title`, boleh 2 baris). `<nama>` dari Pengaturan, awal "Bayu" |
| 2 | Spanduk peringatan bila ada: antrean, atau "Baca notifikasi tidak aktif" |
| 3 | Pilihan periode: Harian, Mingguan, Bulanan (awal), Tahunan |
| 4 | Baris geser: tombol `‹`, "Desember 2026", tombol `›`. Konten juga bisa diusap ke samping |
| 5 | Kartu total bergradasi: **Pemasukan** dan **Pengeluaran**, dua baris sama besar (`amount`), dipisah garis tipis, tiap baris ada ikon panah |
| 6 | Grafik bulat dengan pilihan Pengeluaran / Pemasukan; total di tengah |
| 7 | Rincian kategori: titik warna, nama, persen, jumlah |

Aksi utama: **tombol + di menu bawah**. Waktu sapaan: pagi 04.00–10.59, siang 11.00–14.59, sore 15.00–17.59, malam 18.00–03.59.

### L-05 Transaksi
Judul "Transaksi" dengan tombol "Export" di kanan. Spanduk antrean bila ada. Daftar dikelompokkan per hari, terbaru di atas. Aksi utama: **tombol +**.

Baris: kotak ikon | baris 1: toko, atau keterangan, atau kategori; baris 2: kategori dan jam | jumlah rata kanan. Biaya ditulis "termasuk biaya Rp2.500" di baris 2. Pindah uang: jumlah netral, baris 2 "Pindah uang".

### L-06 Pilihan tombol + (sheet bawah)
Dua tombol besar bertumpuk, tinggi 72: **"Ketik"** (ikon `PencilSimple`, paling bawah, paling dekat jempol) dan "Scan nota" (ikon `Camera`, di atasnya, `primary-soft`). Tutup dengan usap ke bawah, ketuk luar, atau tombol kembali.

### L-07 Form transaksi
| Urutan | Isi |
|---|---|
| 1 | Tombol kembali, judul |
| 2 | Pilihan jenis: Pengeluaran (awal), Pemasukan, Pindah uang |
| 3 | Nominal: awalan "Rp", ukuran `input`, keyboard angka langsung terbuka, titik ribuan otomatis |
| 4 | Kategori: chip berikon yang turun baris; "Lainnya" terpilih. Chip terakhir "Kelola". Disembunyikan untuk Pindah uang |
| 5 | Keterangan (hitungan huruf muncul setelah 160) |
| 6 | Toko |
| 7 | Tanggal dan jam (pemilih bawaan Android) |
| 8 | "Tambah biaya" yang membuka isian Biaya; tidak ada untuk Pemasukan |
| 9 | **"Simpan"** menempel di bawah, tetap terlihat di atas keyboard |

Target M-2: tombol +, "Ketik", nominal, kategori, keterangan, Simpan. Di hasil scan ada foto kecil di atas form (ketuk untuk memperbesar) dan teks "Periksa dulu sebelum disimpan". Keyboard tidak langsung terbuka kecuali total kosong.

### L-08 Detail
Jumlah besar, jenis, lalu daftar: kategori, toko, keterangan, tanggal dan jam, biaya, sumber. Foto nota bila ada (ketuk untuk layar penuh, bisa dicubit). Bawah: **"Ubah"**, dan tombol teks merah "Hapus".

### L-09 Kelola kategori
Pilihan Pengeluaran / Pemasukan, daftar kategori (ikon, nama, tombol ubah dan hapus), **"Tambah kategori"** menempel di bawah. Tambah dan ubah lewat modal satu isian. "Lainnya" dan "Biaya admin" tanpa tombol hapus.

### L-10 Kamera
Pratinjau penuh, bingkai tipis, teks "Pastikan total terlihat jelas", tombol tutup di kiri atas, **tombol potret bulat 72** di bawah tengah. Setelah potret: foto diam dengan "Membaca nota..." dan "Batal".

### L-11 Menunggu dicek
Daftar kartu: ikon arah uang, jumlah (atau "Jumlah belum terbaca"), waktu terima. Ketuk kartu membuka L-12. Aksi utama: **ketuk item paling atas** (terbaru).

### L-12 Cek item
Kartu teks asli notifikasi, lalu isian seperti L-07 (jenis, nominal, biaya, kategori, keterangan). Bawah: **"Setujui"** dan tombol teks merah "Tolak".

### L-13 Tanya
| Urutan | Isi |
|---|---|
| 1 | Judul "Tanya" |
| 2 | Percakapan: pertanyaan di kanan (`primary`), jawaban di kiri (`surface`) |
| 3 | File report berupa kartu: ikon, nama file, tombol "Bagikan" |
| 4 | **Isian "Tulis pertanyaan"** dan tombol kirim, menempel di bawah |

Saat masih kosong ada 3 contoh yang bisa diketuk (mengisi kolom, belum terkirim).

### L-14 Pengaturan
Daftar berkelompok, baris minimal 56.

| Kelompok | Isi |
|---|---|
| Profil | Isian "Nama panggilan" (maksimal 20 karakter), "Simpan" |
| Keamanan | Ganti PIN; saklar "Sidik jari atau wajah" |
| Scan dan chatbot | Isian "API key Gemini" (tersembunyi, ada tombol lihat), "Simpan", **"Tes API key"** |
| Baca notifikasi | Status Aktif / Tidak aktif, "Buka pengaturan HP", "Panduan" |
| Backup Google Drive | "Hubungkan akun Google" atau nama akun; waktu backup terakhir; saklar "Backup otomatis"; "Backup sekarang"; "Pulihkan" |
| Catatan | Kelola kategori |

Aksi utama: **"Backup sekarang"**; bila akun belum terhubung, "Hubungkan akun Google".

### L-15 Panduan baca notifikasi
Langkah bernomor, tiap langkah satu tombol: (1) izinkan notifikasi Kefintrack, (2) aktifkan akses notifikasi (**"Buka pengaturan"**), (3) matikan penghemat baterai untuk Kefintrack. Ada catatan bila saklar berwarna abu-abu: buka Info aplikasi, menu titik tiga, "Izinkan setelan terbatas". Nama menu di HP Infinix wajib dicocokkan saat diuji.

### L-16 Pulihkan
Daftar file (tanggal, jam, ukuran), pilih satu, **"Pulihkan"**, lalu konfirmasi.

### L-17 Export
Isian "Dari tanggal" (awal: tanggal 1 bulan ini) dan "Sampai tanggal" (awal: hari ini), pilihan Excel / PDF, **"Buat file"**. Setelah jadi, menu bagikan Android terbuka.

## 5. Komponen pakai ulang

| Komponen | Variasi | State |
|---|---|---|
| Tombol (52, `rounded-full`) | utama (`primary`), kedua (`primary-soft`), teks, bahaya (`danger`) | normal; ditekan (`primary-pressed`, skala 0,97); fokus (garis 2 `primary` berjarak 2); nonaktif (`disabled` + `text-muted`); memuat (putaran + teks kerja, tidak bisa ditekan) |
| Isian | teks, nominal, pilih tanggal, API key | normal (garis `border`); fokus (garis 2 `primary`); error (garis `danger` + pesan di bawah dengan ikon); nonaktif (latar `surface-muted`) |
| Label isian | selalu tampil di atas isian, bukan hanya teks bayangan | |
| Pilihan bersegmen | jenis, periode, Excel/PDF | aktif (`primary` teks putih); tidak aktif (`surface-muted` teks `text`); nonaktif |
| Chip kategori | ikon + nama | terpilih (`primary-soft`, garis `primary`, tanda centang); biasa; ditekan |
| Baris transaksi | pengeluaran, pemasukan, pindah | normal; ditekan (`surface-muted`); memuat (kerangka) |
| Kartu | putih, total (gradasi, hanya Beranda) | normal; memuat |
| Spanduk | peringatan (`warning-soft`), bahaya (`danger-soft`) | ikon, teks, satu tombol |
| Modal konfirmasi | biasa, bahaya | tombol ditumpuk; tombol aman di bawah untuk aksi bahaya |
| Sheet bawah | pilihan tombol + | buka, tutup |
| Toast | berhasil, gagal | di atas menu bawah, 3 detik, dibacakan pembaca layar |
| Keadaan kosong / error | ikon 48, 1 judul, 1 kalimat, 1 tombol | |

Gradasi memakai `expo-linear-gradient`; grafik bulat memakai `react-native-svg`.

## 6. Keadaan kosong, memuat, dan gagal

Memuat: kerangka abu (tanpa kilau) muncul hanya bila lebih dari 0,3 detik. "-" berarti keadaan itu tidak mungkin terjadi di layar tersebut.

| Layar | Kosong | Memuat | Gagal |
|---|---|---|---|
| L-01 | 6 titik kosong | "Menyimpan PIN..." | "PIN tidak sama. Ulangi dari awal." / "PIN gagal disimpan. Coba lagi." |
| L-02 | 6 titik kosong | "Memeriksa..." | "PIN salah" / "Salah 5 kali. Coba lagi dalam 30 detik." (hitung mundur, tombol nonaktif) / "Sidik jari atau wajah tidak dikenali. Pakai PIN." |
| L-03 | - | "Menghapus data..." | "Data gagal dihapus. Coba lagi." / "Data sudah dihapus, tetapi kunci belum bersih. Tekan "Hapus data" lagi." |
| L-04 | `Rp0` dan `Rp0`, lingkaran abu, "Belum ada transaksi" | kerangka kartu dan grafik | "Data tidak bisa dibaca" + "Coba lagi". Angka **tidak** ditampilkan |
| L-05 | "Belum ada transaksi" + "Tambah" | kerangka 5 baris | "Transaksi tidak bisa dibaca" + "Coba lagi" |
| L-06 | - | - | ditangani di L-10 |
| L-07 | nilai awal F-01.2 | tombol "Menyimpan..." | lihat bagian 7; "Gagal menyimpan. Coba lagi." (isian tetap ada) |
| L-08 | baris tanpa isi disembunyikan | kerangka | "Transaksi tidak bisa dibuka" + "Kembali"; "Foto tidak ditemukan" |
| L-09 | "Belum ada kategori" tidak terjadi ("Lainnya" selalu ada) | kerangka | "Kategori tidak bisa dibaca" + "Coba lagi" |
| L-10 | - | "Membaca nota..." (maks. 30 detik) | tabel pesan scan di bagian 7; total tidak terbaca membuka L-07 dengan total kosong + "Foto ulang" |
| L-11 | "Tidak ada yang menunggu dicek" + "Ke Beranda" | kerangka 3 kartu | "Antrean tidak bisa dibaca" + "Coba lagi" |
| L-12 | isian yang tidak terbaca dikosongkan | "Menyimpan..." | "Lengkapi jenis dan nominal dulu" / "Gagal menyimpan. Item tetap ada di antrean." |
| L-13 | "Tanya soal catatan keuangan" + 3 contoh | "Mencari di catatan..." | pesan penyebab + "Coba lagi" |
| L-14 | "Belum pernah backup"; "Akun belum dihubungkan"; API key kosong | tombol "Mengetes...", "Membackup...", "Menghubungkan..." | tabel pesan di bagian 7; alasan saklar biometrik nonaktif |
| L-15 | - | "Memeriksa status..." | "Akses belum aktif" |
| L-16 | "Belum ada backup" | "Mengambil daftar..." / "Memulihkan..." (tidak bisa ditutup) | "File rusak atau unduhan terputus. Data di HP tidak berubah." + "Coba lagi" |
| L-17 | "Tidak ada transaksi pada periode ini" | "Membuat file..." | "Tanggal awal harus sebelum tanggal akhir" / "Penyimpanan HP penuh. File tidak dibuat." / "File gagal dibuat. Coba lagi." |

## 7. Teks antarmuka

Gaya: pendek, langsung, tanpa sapaan (kecuali Beranda). Bila terpaksa menyebut orang, pakai "kamu". Sebut masalahnya, lalu jalan keluarnya.

**Isian form**
| Kejadian | Teks |
|---|---|
| Nominal kosong atau 0 | "Nominal wajib diisi" |
| Tanggal di masa depan | "Tanggal tidak boleh lebih dari waktu sekarang" |
| Kategori kosong | "Nama kategori wajib diisi" |
| Kategori sama | "Nama ini sudah dipakai" |
| Nama panggilan kosong | "Nama panggilan wajib diisi" |

**Konfirmasi (judul, isi, tombol)**
| Aksi | Teks |
|---|---|
| Hapus transaksi | "Hapus transaksi ini?" / "Foto notanya ikut terhapus." / "Hapus", "Batal" |
| Hapus kategori | "Hapus kategori <nama>?" / "Transaksinya pindah ke Lainnya." / "Hapus", "Batal" |
| Ganda | "Mungkin sudah tercatat" / "Sudah ada pengeluaran <jumlah> pada tanggal ini." / "Tetap simpan", "Batal" (untuk pemasukan atau pindah uang, sebut jenisnya) |
| Tolak antrean | "Tolak item ini?" / "Item dihapus dan tidak dicatat." / "Tolak", "Batal" |
| Hapus data (1) | "Hapus semua data?" / "Semua transaksi dan foto di HP akan hilang." / "Lanjut", "Batal" |
| Hapus data (2) | "Yakin hapus semua?" / "Ini tidak bisa dibatalkan." / "Hapus data", "Batal" |
| Pulihkan | "Ganti data di HP?" / "Transaksi, kategori, antrean, dan nama panggilan diganti isi backup <tanggal>." / "Pulihkan", "Batal" |

**Berhasil (toast)**
"Transaksi disimpan", "Perubahan disimpan", "Transaksi dihapus", "Kategori disimpan", "Item disetujui", "Item ditolak", "PIN disimpan", "Nama disimpan", "API key disimpan", "Backup selesai", "Data dipulihkan". Tes key: "API key berhasil dan bisa digunakan".

**Gagal: scan, tes API key, chatbot** (`<aksi>` = "Scan nota", "Tes", atau "Tanya")
| Penyebab | Teks | Tombol |
|---|---|---|
| Tanpa internet | "<aksi> butuh internet" | "Catat manual" (scan) / "Coba lagi" |
| Izin kamera ditolak | "Izin kamera belum diberikan" | "Buka pengaturan HP" |
| Key kosong | "API key belum diisi" | "Isi di Pengaturan" |
| Key salah | "API key salah atau ditolak Gemini" | "Periksa API key" |
| Kuota habis | "Kuota Gemini habis. Coba lagi nanti." | "Catat manual" (scan) / "Coba lagi" |
| Lebih dari 30 detik | "Gemini tidak menjawab dalam 30 detik" | "Coba lagi" |
| Bukan nota / total tidak terbaca | "Total tidak terbaca. Isi sendiri atau foto ulang." | "Foto ulang" |

**Gagal: backup**
"Backup butuh internet" · "Login Google berakhir. Hubungkan lagi." · "Google Drive penuh" · selalu diikuti "Data di HP tetap aman."

**Spanduk dan status**
- "<n> transaksi menunggu dicek" + "Cek"
- "Baca notifikasi tidak aktif" + "Buka pengaturan"
- "Backup terakhir lebih dari 3 hari" (di Pengaturan)
- Saklar biometrik: "HP ini tidak mendukung sidik jari atau wajah" / "Daftarkan sidik jari atau wajah di pengaturan HP dulu" / "Kunci wajah di HP ini kurang aman. Daftarkan sidik jari di pengaturan HP dulu"
- Notifikasi HP: "Ada transaksi menunggu dicek" (tanpa nominal)

**Chatbot**
- Contoh: "Total pengeluaran bulan ini berapa?", "Beli gas elpiji tanggal berapa saja?", "Buatkan report PDF bulan lalu"
- Tidak ditemukan: "Tidak ditemukan transaksi yang cocok."
- Minta ubah data: "Saya tidak bisa mencatat, mengubah, atau menghapus data. Pakai tombol + atau buka Transaksi."
- Di luar topik: "Maaf, saya hanya bisa membantu soal catatan keuangan di Kefintrack."

## 8. Gerak dan interaksi

| Hal | Aturan |
|---|---|
| Tekan tombol | skala 0,97 dan warna pressed, 100 ms |
| Sheet dan modal | naik atau muncul 220 ms, tutup 160 ms |
| Pindah layar | geser bawaan Android; pindah menu tanpa animasi |
| Ganti periode | isi pudar-muncul 160 ms |
| Grafik bulat | tergambar 300 ms sekali saat data berubah |
| Getar halus | saat Simpan atau Setujui berhasil, dan PIN salah |
| "Kurangi animasi" aktif di HP | semua animasi dimatikan |

Tidak ada layar "berhasil" penuh; cukup toast agar pencatatan tetap cepat.

## 9. Perilaku mobile

- Hanya Android, posisi tegak, dirancang untuk lebar 360–430 dp (Infinix Note 50 Pro).
- Hormati area status bar dan garis gestur (safe area).
- Tombol atau gestur kembali: menutup sheet/modal dulu, lalu layar. Di form yang sudah diisi: "Buang isian?" / "Buang", "Lanjut isi".
- Tombol utama selalu di sepertiga bawah layar. Geser periode tidak boleh bentrok dengan gestur kembali di tepi layar.
- Ikon tanpa teks wajib punya label pembaca layar ("Tambah", "Periode sebelumnya", "Hapus angka").
- Izin, diminta **saat dibutuhkan**, bukan saat pertama buka:

| Izin | Kapan |
|---|---|
| Kamera | pertama kali "Scan nota" |
| Biometrik | saat saklar diaktifkan |
| Kirim notifikasi | di L-15, saat menyiapkan baca notifikasi |
| Akses baca notifikasi (setelan khusus) | di L-15 |
| Pengecualian penghemat baterai | di L-15 (diatur Bos sendiri) |
