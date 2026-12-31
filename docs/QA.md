# Temuan QA

## Task 1 — Development build (2026-12-27, Owik)

### Yang dijalankan

- `bash scripts/cek.sh`: `Test Suites: 2 passed`, `Tests: 9 passed, 9 total`, `HASIL: SEMUA AMAN (4 pemeriksaan, 0 peringatan)`.
- `npx expo config --json` untuk `APP_VARIANT` = kosong, `production`, `production ` (spasi), `PRODUCTION`, `produksi`, `prod`: hanya `production` yang menghasilkan `id.kefintrack.app`; lainnya `.dev`. `allowBackup=false` dan `portrait` di semua hasil.
- Manifest hasil build debug di `android/`, serta `pm list` dan `dumpsys package id.kefintrack.app.dev` di HP (hanya baca).
- Tidak dijalankan: build ulang, prebuild, build release, buka aplikasi, putar layar, hot reload, rollback.

### Kriteria

| Kriteria | Hasil |
|---|---|
| F-01.11 (catat, ubah, hapus tanpa internet) | Belum bisa diuji: fitur catat belum ada |
| applicationId dan nama per varian | Lulus (config; HP hanya berisi `id.kefintrack.app.dev`) |
| `allowBackup: false` | Lulus (manifest gabungan; flag HP tanpa `ALLOW_BACKUP`) |
| Hanya potret | Lulus di konfigurasi dan manifest; rotasi di HP tidak diuji |
| `expo-dev-client`, `npm run android`, terpasang di HP | Terpasang: lulus. Perintah build tidak dijalankan ulang |
| Teks berubah langsung di HP | Tidak diverifikasi QA |

Tidak ada layar baru, jadi DESIGN.md tidak relevan. Komentar pada fungsi baru ada; tidak ada kode debug.

### Temuan

Tidak ada temuan kritis.

**Q1 (sedang): `APP_VARIANT` diabaikan bila folder `android/` sudah ada**
- Ulangi: dengan `android/` varian dev (keadaan sekarang), set `APP_VARIANT=production`, jalankan `npm run android`. Sebaliknya juga: folder hasil prebuild production, variabel dikosongkan.
- Diharapkan: varian mengikuti `APP_VARIANT`.
- Terjadi (dari kode Expo CLI `ensureNativeProject.js`, tidak dijalankan): prebuild hanya jalan bila `android/` belum ada, sehingga identitas lama dipakai. Arah sebaliknya memasang build debug ke `id.kefintrack.app`; bila aplikasi harian bertanda tangan lain, pemasangan gagal dan ada godaan uninstall (data hilang).
- Dokumen: tabel di DEPLOY.md menyebut `npm run android` cukup setelah mengubah `app.config.ts`, bertentangan dengan paragraf di bawahnya yang mewajibkan `prebuild --clean`.

**Q2 (sedang): langkah rollback di DEPLOY.md tidak akan bekerja**
- Ulangi: kembali ke `main`, `npm ci`, `npm run android`.
- Diharapkan: build versi `main` terpasang.
- Terjadi (dari isi `package.json` di main): skripnya `expo start --android`, bukan build. Folder `android/` lama (tidak dilacak git) juga tetap tertinggal.

**Q3 (sedang): skema tautan sama di kedua varian**
- Ulangi: `npx expo config` untuk kedua varian; `scheme` selalu `kefintrack` (juga `exp+kefintrack` di manifest dev).
- Diharapkan: skema berbeda, mis. `kefintrack-dev`.
- Terjadi: bila kedua aplikasi terpasang, tautan `kefintrack://` bisa memunculkan pemilih aplikasi atau masuk ke aplikasi yang salah.

**Q4 (sedang): izin tidak perlu di manifest utama**
- Ulangi: baca `android/app/src/main/AndroidManifest.xml`.
- Diharapkan: hanya izin yang dipakai.
- Terjadi: `SYSTEM_ALERT_WINDOW`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE` ada di manifest utama, jadi diperkirakan ikut ke APK harian (release belum dibuild). Perbaikan bisa lewat `android.blockedPermissions`, paling lambat task 11; `SYSTEM_ALERT_WINDOW` tetap dibutuhkan menu dev.

**Q5 (ringan): perbaikan timeout Gradle hilang setelah `prebuild --clean`**
- Ulangi: ubah `networkTimeout`, lalu `npx expo prebuild --clean --platform android`.
- Diharapkan: DEPLOY.md mengingatkan untuk mengulang perubahan.
- Terjadi (perkiraan, tidak dijalankan): folder dibuat ulang dan dokumen tidak menyebutnya.

**Q6 (ringan): cara mengatur `APP_VARIANT` tidak dijelaskan**
- Ulangi: ikuti DEPLOY.md di PowerShell.
- Diharapkan: ada contoh `$env:APP_VARIANT='production'` dan cara menghapusnya.
- Terjadi: tidak ada; nilai itu bertahan selama sesi terminal dan memengaruhi perintah berikutnya.

**Q7 (ringan, untuk Memeng): `allowBackup=false` belum tentu menutup transfer antar-HP**
- Pada Android 12+, sebagian pabrikan tetap mengizinkan transfer perangkat-ke-perangkat. Tidak diuji; pertimbangkan `dataExtractionRules`.

### Verifikasi ulang (2026-12-27, tanpa build ulang)

- `bash scripts/cek.sh`: `Tests: 11 passed, 11 total`, `HASIL: SEMUA AMAN (4 pemeriksaan, 0 peringatan)`.
- HP (hanya baca): `id.kefintrack.app.dev` diperbarui 01:33, sesudah perubahan `app.config.ts`; skemanya `kefintrack-dev` dan `exp+kefintrack`.
- `expo config --type introspect` pada salinan konfigurasi tanpa folder `android/`: production hanya `kefintrack`; varian uji `kefintrack-dev` dan `exp+kefintrack`. Manifest release production belum dibuild.

| Temuan | Status |
|---|---|
| Q1 | Selesai lewat dokumen (prebuild --clean dan peringatan). Perilaku Expo CLI tetap sama, jadi urutan di DEPLOY.md wajib diikuti |
| Q2 | Selesai di dokumen; langkah rollback belum diuji |
| Q3 | Selesai dan terverifikasi (config, test, HP untuk varian uji) |
| Q4 | Dipindah ke task 11 (tercatat di TASK.md), masih terbuka |
| Q5 | Selesai |
| Q6 | Selesai |
| Q7 | Dipindah ke task 11 (tercatat di TASK.md), masih terbuka |

## Task 2 — Token desain, font, menu bawah, sheet tombol + (2026-12-27, Owik)

### Yang dijalankan
- `bash scripts/cek.sh`: `Test Suites: 7 passed, 7 total`, `Tests: 30 passed, 30 total`, `HASIL: SEMUA AMAN (4 pemeriksaan, 0 peringatan)`.
- `npx expo export --platform android` (keluaran di folder sementara): bundel berhasil.
- Lebar label menu dihitung dari `PlusJakartaSans_500Medium.ttf`.
- HP Infinix X6855 lewat adb: 393 dp, huruf 1,0, mode gelap mati, animasi normal, navigasi 3 tombol. Tidak ada pengaturan yang diubah.
- Tidak dijalankan: buka dingin, build ulang, expo-doctor, keyboard, huruf diperbesar, layar 360 dp, mode gelap, "Kurangi animasi", TalkBack.
- Catatan uji: satu ketukan otomatis mendarat di launcher dan membuka Kamera HP (lihat T7). Tidak ada foto yang diambil (file terbaru di DCIM tertanggal 26 Des).
- Batas uji HP: bundel dimuat 02:06, sedangkan 7 file di `src/` bertanggal ubah 02:15 (isi perubahannya tidak diketahui) dan Metro tidak terlihat berjalan. Hasil "Lulus (HP)" berlaku untuk bundel di HP; ulangi cek singkat setelah bundel dimuat ulang.

### Kriteria
Task 2 tidak merujuk ID kriteria PRD (F-xx), hanya DESIGN 2 dan 3.

| Kriteria | Hasil |
|---|---|
| Pindah 4 menu, menu aktif berikon `fill` dan berwarna `primary` | Lulus (HP) |
| Label dan ikon Phosphor tampil, font Plus Jakarta Sans, latar terang, status bar gelap | Lulus (HP, visual) |
| Tombol + membuka sheet, "Ketik" di bawah "Scan nota", keduanya belum aktif | Lulus (HP) |
| Sheet tutup lewat kembali, ketuk luar, usap ke bawah; usap pendek dan usap ke atas tidak menutup | Lulus (HP) |
| Ketuk + tiga kali cepat, dua kali kembali cepat, ketuk menu bergantian cepat | Lulus (HP) |
| Kembali dari menu lain menuju Beranda | Lulus (HP) |
| Menu tersembunyi saat keyboard terbuka | Belum diverifikasi di HP (belum ada isian); hanya test dengan tiruan |
| Huruf maksimal 1,3 kali | Belum diverifikasi di HP; kode membatasi di `AppText` |
| "Kurangi animasi" mematikan semua animasi | Tidak diuji; dari kode tidak penuh (T2) |
| Font gagal dimuat tidak membuat layar macet | Dari kode: tidak ada penantian font atau splash (font dibundel native) |

### Temuan

**T1 (Wajib perbaiki, sedang): logika sheet baru tanpa test**
- Ulangi: baca `__tests__/components/bottom-sheet.test.tsx`; cari test untuk usap, tombol kembali, dan "Kurangi animasi".
- Diharapkan: test untuk ambang usap (jarak 64, kecepatan 0,5, kembali ke posisi), `onRequestClose`, dan `useReduceMotion` (aturan "kode baru wajib punya test").
- Terjadi: hanya tiga test (tertutup, ketuk latar, hilang setelah ditutup).

**T2 (Wajib perbaiki, ringan; dari kode): sheet tetap beranimasi saat "Kurangi animasi" aktif**
- Ulangi: aktifkan "Kurangi animasi", buka sheet, usap ke bawah pendek lalu lepas.
- Diharapkan: sheet langsung kembali tanpa gerak (DESIGN bagian 8).
- Terjadi (perkiraan): `snapBack` di `src/components/bottom-sheet.tsx` selalu 160 ms; hanya gerak buka/tutup yang memeriksa pengaturan.

**T3 (Saran, ringan): "Pengaturan" di bawah 14 pada layar 360 dp**
- Ulangi: jalankan di layar 360 dp, huruf 1,0.
- Diharapkan: tidak ada teks di bawah 14 (DESIGN 2.2).
- Terjadi (hitungan): slot menu 74 dp, label 77,8 dp, jadi mengecil ke sekitar 13,3. Pada 393 dp huruf 1,15 dan 1,3 label juga dikecilkan (89,4 dan 101 dp ke slot 82 dp), sehingga lebih kecil daripada label lain. Apakah `adjustsFontSizeToFit` mengecil mulus atau memotong di Android belum diuji.

**T4 (Saran, sedang; wajib sebelum task 6): mode gelap HP belum dikunci**
- Ulangi: aktifkan mode gelap HP, buka aplikasi.
- Diharapkan: seluruh aplikasi tetap terang (mode gelap tidak dirancang).
- Terjadi (dari kode, tidak diuji): `userInterfaceStyle` kosong dan tema native `Theme.AppCompat.DayNight`; React Native membuat ikon bilah navigasi terang mengikuti HP. Dialog, pemilih tanggal, dan isian di task berikutnya berisiko ikut gelap. Perbaikan di Android memerlukan `userInterfaceStyle: 'light'` beserta `expo-system-ui` dan build ulang.

**T5 (Saran, ringan): state tombol DESIGN bagian 5 dan 8 belum lengkap**
- Ulangi: tekan "Scan nota".
- Diharapkan: warna berubah saat ditekan, gerak 100 ms, garis fokus.
- Terjadi (dari kode): tombol kedua hanya mengecil; 100 ms dan garis fokus belum ada (dua yang terakhir sudah dicatat di PROGRESS).

**T6 (Saran, ringan): `snapBack` tanpa docblock**
- Ulangi: baca `createSwipeResponder` di `bottom-sheet.tsx`.
- Diharapkan: setiap fungsi berkomentar. Terjadi: fungsi dalam `snapBack` tidak.

**T7 (Saran, pengamatan): sekali, kembali sesaat setelah + mengeluarkan aplikasi**
- Ulangi: ketuk + lalu langsung tombol kembali (`adb shell "input tap 540 2237; input keyevent 4"`).
- Diharapkan: sheet tertutup, tetap di aplikasi.
- Terjadi: sekali aplikasi pindah ke belakang (disimpulkan dari log: launcher tampil sesudahnya). Tidak terulang pada 20 percobaan berjeda 0 sampai 0,3 detik. Dugaan: kembali tiba sebelum Modal tampil. Kecil kemungkinannya terjadi dengan jari.

Kode debug (`console.`, `debugger`, `TODO`) tidak ditemukan di `src`, `__tests__`, `app.config.ts`.

### Verifikasi ulang Task 2 (2026-12-27, kode dan jest saja, HP tidak disentuh)
- `bash scripts/cek.sh`: `Tests: 37 passed, 37 total`, `HASIL: SEMUA AMAN (4 pemeriksaan, 0 peringatan)`.
- `npx jest bottom-sheet --verbose --coverage`: 10 test lulus; `bottom-sheet.tsx` 92,85% baris, `use-reduce-motion.ts` 100%.

| Temuan | Status |
|---|---|
| T1 (test usap, kembali, "Kurangi animasi") | Tertutup. Sisa saran ringan: syarat arah usap dan `onPanResponderMove` (baris 55-56) belum ditest |
| T2 (`snapBack` mengabaikan "Kurangi animasi") | Tertutup di kode dan test; belum diuji di HP |
| T6 (`snapBack` tanpa docblock) | Tertutup |
| T3, T4, T5, T7 | Tidak diperiksa ulang, masih terbuka |

## Task 3 — Format uang dan validasi transaksi (2026-12-27, Owik)

### Yang dijalankan
- `bash scripts/cek.sh`: `Test Suites: 10 passed, 10 total`, `Tests: 80 passed, 80 total`, `HASIL: SEMUA AMAN (4 pemeriksaan, 0 peringatan)`.
- Skrip percobaan di folder sementara luar repo (TypeScript ditranspilasi, dijalankan dengan Node, lalu dihapus) untuk `formatRupiah`, `formatSignedRupiah`, `validateTransaction`, `toErrorCode`. File task masih untracked, jadi ditinjau langsung (`git diff main` kosong).
- Tidak dijalankan: uji di HP (belum ada layar), penyimpanan dan tampilan pesan (belum ada service dan form).

### Kriteria
| Kriteria | Hasil |
|---|---|
| F-01.3 nominal kosong atau 0 ditolak | Lulus untuk logika (`0`, `NaN`, `null`, negatif menghasilkan `AMOUNT_REQUIRED`). "Data tidak tersimpan" dan teks pesan belum bisa diuji (task 5 dan 6) |
| F-01.4 tanggal lebih dari sekarang ditolak | Lulus untuk logika (`now` diterima, `now + 1` dan `Infinity` menghasilkan `DATE_IN_FUTURE`). Teks pesan belum bisa diuji |
| Nominal 1 sampai 999.999.999.999, bulat | Lulus |
| Biaya 0 sampai 999.999.999.999, diabaikan pada pemasukan | Lulus |
| Keterangan 200, toko 100 (setelah dipangkas) | Lulus (satu emoji dihitung 2) |
| Format `Rp1.500.000`, `+`, `−`, pindah uang tanpa tanda | Lulus untuk rupiah bulat 0 ke atas |
| Kode error sama dengan API.md bagian 2 | Lulus |

Komentar ada di semua fungsi dan kelas (constructor `AppError` dijelaskan di docblock kelas). Tidak ada kode debug.

### Temuan
Tidak ada temuan Wajib. Semua di bawah adalah Saran; sebagian besar hanya terjadi bila tipe TypeScript dilanggar (data dari luar).

| No | Tingkat | Langkah mengulang | Diharapkan | Terjadi |
|---|---|---|---|---|
| S1 | ringan | `validateTransaction` dengan `store: null`, `note: null`, atau `store: 5` | kode error atau dianggap kosong | melempar `TypeError`. Perlu diingat di task 25 (Gemini boleh `null`) dan task 38 (pulihkan) |
| S2 | ringan | `type: 'abc'` atau `undefined`; `source: 'abc'` | ditolak | lolos (`null`); `formatSignedRupiah(5000, 'abc')` menghasilkan `undefinedRp5.000` |
| S3 | ringan | `fee: NaN` (mis. `parseInt('')` dari isian biaya kosong) atau `fee: null` | dianggap tanpa biaya | `UNKNOWN`, pengguna hanya melihat "Gagal. Coba lagi." Form task 6 harus mengirim `undefined` atau 0 |
| S4 | ringan | catatan 101 emoji, atau teks 201 huruf | pesan yang menjelaskan batas | `UNKNOWN`; 101 emoji ditolak walau terlihat 101 karakter. Form wajib membatasi panjang isian; kode khusus perlu perubahan API.md |
| S5 | ringan | `formatRupiah(-1500)`, `(1234.5678)`, `(NaN)`, `(Infinity)` | ditolak atau tetap terbaca | `Rp-1.500`, `Rp1.234.5.678`, `RpNaN`, `RpInfinity`. Di luar kontrak (rupiah bulat, 0 ke atas) |
| S6 | ringan | `occurredAt` = `0`, `-1`, `-9e15`, atau epoch dalam detik | ditolak | lolos; PRD tidak menetapkan batas bawah, `-9e15` bukan tanggal yang sah |
| S7 | ringan | `amount: undefined` | `AMOUNT_REQUIRED` | `UNKNOWN` |

Untuk task 5: `categoryId` (`-1`, `NaN`) tidak diperiksa di sini, jadi harus dijaga service atau database.

## Task 4 — Database, migrasi, kategori bawaan (2026-12-27, Owik)

### Yang dijalankan
- `bash scripts/cek.sh`: `Test Suites: 13 passed, 13 total`, `Tests: 93 passed, 93 total`, `HASIL: SEMUA AMAN (4 pemeriksaan, 0 peringatan)`.
- Skrip Node di folder scratchpad (luar repo): `client.ts`, `seed.ts`, `schema.ts` asli dan migrator `drizzle-orm/expo-sqlite` asli, dengan `expo-sqlite` ditiru di atas better-sqlite3 (memori).
- Versi paket di `package-lock.json` dibandingkan dengan `main`: 0 berubah, 0 hilang, 91 baru.
- Tidak dijalankan: apa pun di HP, adb, Metro, bundel Metro (`inline-import` untuk `.sql`), dan `expo-sqlite` asli. "Aplikasi tetap terbuka di HP" tidak saya uji sendiri; menurut koordinator, varian dev sudah terbuka di HP Bos (08.15, dan sekali lagi setelah ditutup penuh) dan `kefintrack.db` terbentuk.

### Kriteria
| Kriteria | Hasil |
|---|---|
| F-01.9 tambah, ganti nama, hapus kategori; transaksi pindah ke "Lainnya" | **Belum bisa diuji**, belum ada service dan layar (task 9) |
| Kategori bawaan sama dengan PRD F-01 (7 pengeluaran, 3 pemasukan) | Lulus |
| Seed diulang, 3 panggilan bersamaan pada database baru | Lulus (10 kategori, 1 baris migrasi) |
| Seed gagal di tengah lalu coba lagi | Lulus (0 baris saat gagal, 10 sesudah diulang) |
| Migrasi gagal di tengah lalu coba lagi | Lulus (tabel dibatalkan seluruhnya, hanya `__drizzle_migrations` tersisa) |
| Nama kembar beda huruf besar dan spasi tepi | Lulus (ditolak indeks unik) |
| Foreign key: kategori tidak ada, hapus kategori berpakai | Lulus (ditolak) |
| Layar gagal dan "Coba lagi" (DESIGN bagian 6) | Lulus di jest; belum dilihat di HP |

Komentar ada di semua fungsi dan komponen baru. Tidak ada kode debug (`console.warn` berisi kode saja, disengaja).

### Temuan
**Wajib:** tidak ada.

**Saran**

| No | Tingkat | Langkah mengulang | Diharapkan | Terjadi |
|---|---|---|---|---|
| S1 | sedang | Isi database (kategori + 1 transaksi berkategori), tambahkan migrasi kedua yang menyusun ulang `categories` (pola drizzle-kit: `PRAGMA foreign_keys=OFF`, tabel baru, `DROP TABLE`, ganti nama), panggil `prepareDatabase` | migrasi berhasil | `FOREIGN KEY constraint failed`, juga saat diulang; pengguna tertahan di "Data tidak bisa dibaca". Sebab: `client.ts` menyalakan foreign key **sebelum** `migrate`, dan `PRAGMA foreign_keys=OFF` diabaikan di dalam transaksi. Migrasi yang sama berhasil bila foreign key mati. Belum terjadi pada migrasi sekarang; test memakai database kosong sehingga tidak akan menangkapnya. Usul: nyalakan sesudah `migrate` (ubah juga urutan di `client.test.ts`) |
| S2 | ringan | Sisipkan langsung: `amount` 0, -5, 1.5, 1e13; `fee` -1; pemasukan ber-`fee`; `note` 201; `store` 101; `type` 'abc'; pengeluaran tanpa kategori atau berkategori pemasukan | ditolak (catatan kolom ARCHITECTURE bagian 4) | semua diterima; skema tidak punya `CHECK`. Task 5, 25, dan 38 wajib lewat validasi. Bila `CHECK` diinginkan, paling murah ditambah sekarang sebelum migrasi ini di-merge |
| S3 | ringan | Sisipkan kategori: nama kosong, 31 huruf, `type` 'transfer', "Makan  dan minum" (spasi ganda), "Belanja" + karakter lebar nol, "Café" NFC lalu NFD; hapus "Lainnya" pemasukan yang belum dipakai | ditolak atau dianggap kembar | semua diterima. Untuk service kategori (task 9): batas panjang, normalisasi nama, lindungi `system_key` |
| S4 | ringan | Tabel `categories` berisi 1 baris buatan tanpa "Lainnya", lalu `prepareDatabase` | kategori wajib tersedia | seed dilewati, "Lainnya" tidak ada. Tidak bisa terjadi lewat seed; pulihkan backup (task 38) harus menolak isi tanpa "Lainnya" dan "Biaya admin" |
| S5 | ringan | Dari kode: `openDatabaseSync` dipanggil saat modul `client.ts` diimpor. Buat ia gagal (penyimpanan bermasalah) | layar gagal + "Coba lagi" | error terlempar di luar `prepareDatabase`, aplikasi berhenti. Tidak diuji di HP |
| S6 | ringan | Bandingkan `error-state.tsx` dengan DESIGN bagian 5 | ikon, judul, 1 kalimat, 1 tombol | tanpa kalimat (tabel bagian 6 hanya memberi judul dan tombol; DESIGN perlu diselaraskan) |
| S7 | ringan | Baca `seed.test.ts` dan `client.test.ts` | jalur HP ikut dites | test memakai migrator better-sqlite3 (membaca folder), bukan `drizzle/migrations.js`; belum ada test seed gagal di tengah dan panggilan bersamaan |

**Catatan untuk uji di HP:** `expo-sqlite` modul native baru, jadi development build harus dibuat ulang (`npm run android`); `babel.config.js` dan `metro.config.js` berubah, jadi Metro harus dimulai ulang dengan cache bersih.

### Verifikasi ulang S1 (2026-12-27, kode dan jest saja)
- **Beres.** `client.ts` mematikan foreign key, memigrasi, lalu menyalakannya sebelum seed. `__tests__/db/client-migration.test.ts` menyusun ulang `categories` pada database berisi data (juga sesudah migrasi gagal), lalu memastikan foreign key menyala lagi.
- `bash scripts/cek.sh`: `Test Suites: 14 passed, 14 total`, `Tests: 94 passed, 94 total`, `HASIL: SEMUA AMAN (4 pemeriksaan, 0 peringatan)`.
- S2 sampai S7 tidak diperiksa ulang, masih terbuka (S7: `drizzle/migrations.js` kini ikut dipakai test baru).

## Task 55 — Rapikan fungsi uang dan validasi (2026-12-28, Owik)

### Yang dijalankan
- `bash scripts/cek.sh`: `Test Suites: 14 passed, 14 total`, `Tests: 115 passed, 115 total`, `HASIL: SEMUA AMAN (4 pemeriksaan, 0 peringatan)`.
- Skrip Node di scratchpad (luar repo) membandingkan `validateTransaction` versi HEAD dan versi baru: 89 kasus satu isian dan 200.000 gabungan acak. Tidak ada input yang dulu mendapat kode error lalu kini diterima, dan tidak ada `THROW` baru. Pengecualian yang disengaja: `store`/`note` `null` dulu `THROW`, kini diterima.
- Tidak dijalankan: uji di HP, adb, Metro, penyimpanan dan teks pesan (service dan form belum ada).

### Kriteria
| Kriteria | Hasil |
|---|---|
| F-01.3 nominal kosong atau 0 ditolak | Lulus untuk logika (`undefined`, `null`, `''`, `0`, `NaN`, negatif) |
| F-01.4 tanggal lebih dari sekarang ditolak | Lulus untuk logika (`now` diterima, `now + 1` ditolak) |
| Batas nominal, biaya, toko 100, keterangan 200 | Lulus, sama dengan versi lama |
| Task 55: `store`/`note` bukan teks tidak melempar `TypeError` | Lulus |
| Task 55: `type`/`source` tak dikenal ditolak | Lulus |
| Task 55: `amount` kosong menghasilkan `AMOUNT_REQUIRED` | Lulus |
| Task 55: pindah tipe, docblock `constructor`, `ONE_DAY_MS` | Lulus |

S1 dan S7 task 3 tertutup. S2 tertutup untuk validasi. Komentar tersedia di fungsi baru, tidak ada kode debug baru.

### Temuan
Wajib: tidak ada. Saran:

| No | Tingkat | Langkah mengulang | Diharapkan | Terjadi |
|---|---|---|---|---|
| S1 | ringan | `fee: null` pada pengeluaran | dianggap tanpa biaya, seperti `store`/`note` `null` | `UNKNOWN` (perilaku lama, bagian S3 task 3). Perlu diingat di task 25 dan 38 |
| S2 | ringan | Baca test: tidak ada kasus gabungan jenis/asal salah dengan error lain | urutan "jenis dan asal paling akhir" dikunci test | belum dites (dicoba manual: `amount: 0` + `type: 'abc'` menghasilkan `AMOUNT_REQUIRED`) |
| S3 | ringan | `formatSignedRupiah(5000, 'abc' as TransactionType)` (dari kode, `money.ts` hanya berubah impor) | tidak menampilkan `undefined` | `undefinedRp5.000` (sisa S2 task 3); data wajib lewat validasi sebelum disimpan |
| S4 | ringan | `validateTransaction(null, now)` | kode error | `TypeError` (perilaku lama). Task 25 dan 38 harus memastikan datanya objek |

## Task 56 — Rapikan lapisan database (2026-12-28, Owik)

### Yang dijalankan
- `bash scripts/cek.sh`: `Test Suites: 16 passed, 16 total`, `Tests: 125 passed, 125 total`, `HASIL: SEMUA AMAN (4 pemeriksaan, 0 peringatan)`.
- Skrip Node di scratchpad (luar repo): `client.ts` asli dengan driver dan migrator drizzle expo-sqlite asli di atas better-sqlite3 (`expo-sqlite` ditiru).
- SQL/skema: dibaca dari diff. `drizzle/` tidak berubah terhadap main; di `schema.ts` hanya daftar `enum` (tingkat tipe) yang diganti konstanta dengan nilai dan urutan sama.
- Tidak dijalankan: `drizzle-kit generate` (izin ditolak), uji di HP, adb, Metro.

### Kriteria
| Kriteria | Hasil |
|---|---|
| Satu konstanta `as const` untuk jenis transaksi, sumber, kategori | Lulus |
| Kode error diketik `ErrorCode` | Lulus (`tsc`) |
| Impor modul tidak membuka database | Lulus |
| Gagal buka menampilkan "Coba lagi" (DESIGN bagian 6), lalu masuk | Lulus di jest; belum di HP |
| Gagal buka 2 kali lalu berhasil; 3 panggilan bersamaan dengan buka pertama gagal | Lulus (berikutnya membuka lagi) |
| 5 panggilan bersamaan pada database baru | Lulus (buka 1 kali, 10 kategori, 1 migrasi) |
| Gagal sekali di migrasi, seed, atau `foreign_keys = ON`, lalu coba lagi | Lulus (koneksi sama, foreign key menyala, 10 kategori) |
| Test `toNameKey`, seed gagal di tengah, `drizzle/migrations.js`, `toMigrationKey` | Lulus |
| Keputusan `CHECK` sebelum task 5 | Lulus (Bos, tercatat di PROJECT.md) |

Komentar tersedia di fungsi dan tipe baru, tidak ada kode debug baru. S5 dan S7 task 4 tertutup (S5 belum dilihat di HP).

### Temuan
Wajib: tidak ada. Saran:

| No | Tingkat | Langkah mengulang | Diharapkan | Terjadi |
|---|---|---|---|---|
| S1 | ringan | Panggil `getDatabase()` sebelum `prepareDatabase`, atau di tingkat modul sebuah layar (task 5/7) | tidak bisa, atau tetap tertangkap layar gagal | database terbuka tanpa migrasi; bila gagal buka, error terlempar sinkron di luar gerbang. Belum ada pemakai; hanya dijaga komentar |
| S2 | ringan | Baca "Selesai bila" task 56, lalu task 9 dan 38 di TASK.md | syarat nama kategori, lindungi "Lainnya", tolak backup tanpa "Lainnya" tercatat di task 9 dan 38 | hanya tercatat di task 56, mudah terlewat sesudah dicentang (task 9 hanya menyebut nama kembar beda huruf besar) |
| S3 | ringan | Pindahkan test bundel di `client-migration.test.ts` ke bawah test yang memanggil `addMigration` | test tidak bergantung urutan | gagal, karena bundel diubah bersama; hanya dijaga komentar (dari kode) |

## Task 5 — Service transaksi (2026-12-28, Owik)

### Yang dijalankan
- `bash scripts/cek.sh`: `Test Suites: 17 passed, 17 total`, `Tests: 139 passed, 139 total`, `HASIL: SEMUA AMAN (4 pemeriksaan, 0 peringatan)`.
- `npx jest __tests__/services/transactions --coverage`: 14 lulus; `transactions.ts` 100% baris dan cabang.
- Test percobaan sementara (sudah dihapus): kasus tidak normal di better-sqlite3, dan CRUD lewat driver drizzle `expo-sqlite` asli dengan `expo-sqlite` ditiru. Keduanya berjalan.
- Mutasi: penentu urutan `desc(transactions.id)` dibuang sementara lalu dikembalikan; 14 test tetap lulus (lihat S1).
- Tidak dijalankan: uji di HP, adb, Metro, mode pesawat, `expo-sqlite` asli.

### Kriteria
| Kriteria | Hasil |
|---|---|
| F-01.1 tersimpan dan muncul di daftar | Lulus di lapisan service. Total dashboard belum bisa diuji (service `summary` belum ada) |
| F-01.5 pindah uang tetap di daftar, tanpa kategori | Lulus. "Tidak masuk total" belum bisa diuji (`summary`) |
| F-01.6 biaya dihitung sebagai pengeluaran | Lulus hanya penyimpanan `fee` (dipaksa 0 pada pemasukan). Perhitungan belum bisa diuji (`summary`) |
| F-01.7 ubah dan hapus, daftar mengikuti | Lulus di service. Konfirmasi hapus, layar, dan total belum bisa diuji |
| F-01.11 tanpa internet | Dari kode: tidak ada pemanggilan jaringan. Belum diuji di HP |

Lulus pada percobaan: ubah/ambil id tak ada (`999`, `-1`, `NaN`, `1.5`), hapus id tak ada (tanpa error), pengeluaran ke pindah uang (kategori lama dibuang) dan sebaliknya ("Lainnya"), pengeluaran ke pemasukan dengan kategori lama (ditolak), `from` = `to`, kutip dan teks SQL tersimpan apa adanya, database hanya-baca atau tertutup menjadi `DB_WRITE_FAILED`.

Komentar ada di semua fungsi dan tipe baru; tidak ada kode debug.

### Temuan
Wajib: tidak ada. Saran:

| No | Tingkat | Langkah mengulang | Diharapkan | Terjadi |
|---|---|---|---|---|
| S1 | ringan | Buang `desc(transactions.id)`, jalankan test; atau sengaja tutup database lalu `updateTransaction` di test | urutan waktu sama dan gagal tulis saat ubah dikunci test | keduanya tidak dites (perilaku sekarang benar: `[3,2,1]`, `DB_WRITE_FAILED`) |
| S2 | ringan | Buat transaksi, hapus yang terakhir, buat lagi | id baru tidak sama | id dipakai ulang (4 lalu 4). Layar detail/ubah yang basi bisa mengenai transaksi lain; perhatikan juga di task 26 dan antrean |
| S3 | ringan | `categoryId: null` | dianggap tidak dipilih ("Lainnya"), seperti `store` `null` | `UNKNOWN`. Perlu diingat di task 25 dan antrean |
| S4 | ringan | `categoryId: '2'` (melanggar tipe) | ditolak | diterima sebagai kategori 2 |
| S5 | ringan | `updateTransaction` pada transaksi `scan` berkategori dengan input tanpa `categoryId`/`fee`/`store`/`note` dan `source: 'manual'` | (sesuai kontrak "isi baru lengkap") | nilai lama diganti bawaan, asal berubah. Form ubah wajib mengirim semua isian termasuk `source` |
| S6 | ringan | `listTransactions(db, { from: 2000, to: 0 })` atau `from: NaN` | `RANGE_INVALID` atau dicatat di kontrak | daftar kosong tanpa error. Pemilih rentang (export) harus memeriksa sendiri |
| S7 | ringan | `store` berisi hanya U+200B; `photoFile: ''` | `null` | tersimpan apa adanya |
| S8 | ringan | Bandingkan API.md bagian 3 | `findSameAmountOnDate` dan hapus foto ada | belum ada (di luar langkah task 5; tercakup task 26). Pastikan task 26 menyebut fungsi ini |

## Task 53 — Mode terang dan tampilan menu (2026-12-28, Owik)

### Yang dijalankan
- `bash scripts/cek.sh` pertama: `Test Suites: 1 failed, 17 passed, 18 total`, `Tests: 1 failed, 148 passed, 149 total`, `HASIL: ADA YANG GAGAL` (`button.test.tsx`, lihat S1).
- `npx jest button.test.tsx` 3 kali: 6 lulus. `cek.sh` kedua: `Test Suites: 18 passed`, `Tests: 149 passed, 149 total`, `HASIL: SEMUA AMAN (4 pemeriksaan, 0 peringatan)`.
- Test percobaan jest sementara (sudah dihapus), hitungan lebar label dari `PlusJakartaSans_500Medium.ttf`, `npx expo config --type public` (`userInterfaceStyle: 'light'`).
- Tidak dijalankan: HP, adb, Metro, prebuild/build ulang, mode gelap, huruf diperbesar di HP, TalkBack, keyboard/D-pad fisik, jari digeser keluar tombol (butuh ukuran asli).

### Kriteria (task 53 tidak merujuk ID F-xx; DESIGN 5 dan 8)
| Kriteria | Hasil |
|---|---|
| Mode terang dikunci | Lulus di konfigurasi; belum diuji di HP (perlu prebuild dan build ulang) |
| "Pengaturan" tidak mengecil di 360 dp | Lulus secara hitungan (huruf 1,0 sampai 1,3 tetap penuh); belum dilihat di HP |
| "Scan nota" berubah warna saat ditekan | Lulus di jest |
| Gerak tekan 100 ms; 0 ms bila "Kurangi animasi" | Lulus di jest |
| Garis fokus 2 `primary` berjarak 2 | Lulus di jest (muncul/hilang); tampilan belum diuji |
| Token latar gelap sheet | Belum dikerjakan di diff ini (PR dokumen DESIGN) |
| State nonaktif dan memuat tombol | Belum ada di `Button` (di luar langkah task 53) |

Lulus pada percobaan: tekan lalu direbut (warna dan skala kembali, `onPress` tidak jalan); sheet ditutup saat tombol tertekan dan fokus lalu dibuka lagi (bersih, tanpa `console.error`); unmount saat menunggu lepas; tombol `disabled` tidak bisa ditekan.

Komentar ada di fungsi dan komponen baru; tidak ada kode debug.

### Temuan
Wajib: tidak ada dari perilaku kode. Saran:

| No | Tingkat | Langkah mengulang | Diharapkan | Terjadi |
|---|---|---|---|---|
| S1 | sedang | `bash scripts/cek.sh` saat mesin sibuk/cache dingin | selalu hijau | sekali gagal 1 test di `button.test.tsx` (blok `it.each` warna pressed). Pesan error terpotong; dugaan batas waktu 5 detik, belum dipastikan. Tidak terulang (4 kali) |
| S2 | ringan | Ketuk tombol dua kali cepat | - | `onPress` jalan 2 kali; belum berdampak, tetapi Simpan (task 6) harus mencegah simpan ganda dan butuh state memuat/nonaktif |
| S3 | ringan | Fokuskan menu bawah dengan keyboard/D-pad | garis fokus seperti tombol | menu (`tab`) tidak memakai `PressableScale`, tanpa garis buatan |
| S4 | ringan | Baca test | warna pressed tombol + dan lepas tekan dikunci test | tidak dites (dicoba manual: lepas tekan mengembalikan keadaan) |
| S5 | ringan | Baca "Langkah" task 53 sebelum dicentang | token latar gelap sheet ada atau dipindah ke task tersendiri | belum ada; mudah terlewat |

## Task 6, 7, 59 — Form tambah, daftar transaksi, migrasi AUTOINCREMENT (2026-12-28, Owik)

### Yang dijalankan
- `bash scripts/cek.sh`: `Test Suites: 23 passed, 23 total`, `Tests: 207 passed, 207 total`, `HASIL: SEMUA AMAN (4 pemeriksaan, 0 peringatan)`.
- Test percobaan sementara (sudah dihapus, `git status` bersih sesudahnya):
  - migrasi 0000 lalu 0001 lewat `client.ts` dan migrator drizzle expo-sqlite asli di atas better-sqlite3, 10.000 baris berisi unicode, baris baru, nilai batas, dijalankan dua kali;
  - form dengan navigator asli (`renderRouter`): kembali saat terisi, simpan, tautan langsung;
  - ketukan ganda, tempel nominal, teks tak terlihat, pergantian hari.
- Tidak dijalankan: apa pun di HP, adb, Metro, `expo-sqlite` asli, mode pesawat, keyboard, pemilih tanggal asli, huruf 1,3, pengukuran M-2. `babel.config.js`, `eslint.config.js`, dan komponen task 54 tidak diuji khusus di luar `cek.sh`.

### Kriteria
| Kriteria | Hasil |
|---|---|
| F-01.1 Simpan, muncul di daftar, total dashboard berubah | Lulus untuk simpan dan daftar (jest). Total dashboard belum bisa diuji (fase 2) |
| F-01.2 Nilai awal form | Lulus (jest) |
| F-01.3 Nominal kosong/0 ditolak | Lulus (jest; juga biaya tanpa nominal) |
| F-01.4 Tanggal masa depan ditolak | Lulus (jest, pemilih ditiru) |
| F-01.5 Pindah uang tidak masuk total, tampil di daftar | Lulus untuk tampil di daftar. Total belum bisa diuji |
| F-01.6 Biaya dihitung pengeluaran | Lulus untuk simpan dan tampilan "termasuk biaya". Total belum bisa diuji |
| F-01.7 Ubah dan hapus | Belum dikerjakan (task 8) |
| F-01.8 Keadaan kosong + "Tambah" | Lulus (jest) |
| F-01.9, F-01.10 Kelola kategori | Belum dikerjakan (task 9) |
| F-01.11 Tanpa internet | Dari kode: tidak ada `fetch` di `src/`. Belum diuji di HP |
| M-2 di bawah 10 detik | Belum diuji |
| Task 6: "Simpan" dua kali tidak menyimpan dua kali; toast; "Buang isian?" | Lulus (jest, termasuk navigator asli) |
| Task 7: kosong, memuat, gagal, "Coba lagi", ikut berubah | Lulus (jest; pendengar perubahan ditiru) |
| Task 59: data lama utuh, id terhapus tidak dipakai ulang | Lulus (10.000 baris identik, index ada lagi, foreign key menyala, gagal di tengah dibatalkan) |

DESIGN L-05/L-07: urutan dan teks sesuai. Belum ada dan memang milik task lain: chip "Kelola" (task 9), tombol "Export" (fase 7), spanduk antrean (fase 5). Komentar tersedia di fungsi dan komponen baru; tidak ada kode debug (`console.warn` berisi kode error saja).

### Temuan
Tidak ada temuan kritis pada kode.

| No | Tingkat | Kapan | File:baris | Langkah mengulang | Diharapkan | Terjadi |
|---|---|---|---|---|---|---|
| W1 | sedang (proses) | sekarang, sebelum uji HP | `android/` (APK debug 14.50), `src/features/transaksi/date-time-field.tsx:2` | Muat bundel baru di development build lama | Aplikasi terbuka | Diperkirakan error modul native: APK dibuat sebelum task 6 (18.35), `autolinking.json` tidak memuat datetimepicker. Jalankan `npm run android` |
| W2 | ringan (dokumen) | sekarang, sebelum PR | `docs/PROGRESS.md:4` | Baca "Status saat ini" | Task 6, 7, 52, 54, 57, 58, 59 tercatat | Masih "Task 53 ... Berikutnya: task 6" |
| B1 | ringan | tunda (task 10) | `src/features/transaksi/transaction-list.tsx:60` | Daftar kosong, ketuk "Tambah" dua kali sangat cepat | Satu form | Di jest `router.push` 2 kali, jadi form bisa bertumpuk. Tombol "Ketik" (`add-options-sheet.tsx:26`) hanya dijaga sesudah render ulang. Belum dicoba di HP |
| B2 | ringan | tunda | `src/features/transaksi/use-now.ts:11` | Biarkan aplikasi di depan melewati 00.00, catat transaksi | "Hari ini" | Judul "Sel, 29 Des 2026", dan hari sebelumnya masih "Hari ini" sampai aplikasi ke belakang lalu depan |
| B3 | ringan | tunda | `src/lib/money.ts:43` | Tempel `1.500,50` atau `Rp1.500.000,00` ke Nominal | Ditolak atau sen dibuang | Menjadi 150050 dan 150000000 (100 kali lipat) |
| B4 | ringan | tunda (= S7 task 5) | `src/features/transaksi/describe-transaction.ts:24` | Toko diisi hanya U+200B | Judul memakai keterangan atau kategori | Judul baris kosong |
| B5 | ringan, dari kode | tunda, cek di HP | `src/features/transaksi/transaction-form.tsx:92` | Pilih jam masa depan, buka keyboard Keterangan, ketuk "Simpan" | Pesan terlihat | Hanya error nominal yang digulir; pesan tanggal ada di bawah isian dan bisa di luar pandangan |

Catatan untuk task 9 (belum berdampak sekarang):
- Ganti nama kategori tidak memperbarui daftar, karena `useLiveQuery` hanya memantau `transactions` (`use-transaction-list.ts:23`).
- Kategori bawaan yang diganti nama kehilangan ikonnya, karena ikon dipilih dari nama (`category-icons.ts:20`).

Saran test: simpan test form dengan navigator asli; test sekarang meniru `usePreventRemove` sehingga urutan "tersimpan lalu tutup tanpa dialog" tidak terkunci.

## QA task 8-9 (dd8617e..c4ded12), 2026-12-29

### Hasil uji
- `bash scripts/cek.sh` sebelum test sementara QA dibuat: SEMUA AMAN, 28 suite, 294 test lulus, 4 pemeriksaan, 0 peringatan.
- Test sementara `__tests__/zz_qa/qa.test.tsx`: 6 skenario dijalankan (test ini mencetak perilaku, bukan menegaskan). Belum dihapus karena izin `rm` ditolak.
- Migrasi 0002 (better-sqlite3): gagal di tengah dibatalkan penuh (kolom `icon_key` tidak ada, versi tetap 2), ulang berhasil, transaksi utuh, foreign key menyala. Kategori bawaan yang sudah diganti nama tidak diberi ikon (jatuh ke Tag); tidak bisa terjadi di rilis lama karena ganti nama baru ada di task 9. Database baru dan upgrade: tercakup test proyek.
- Hapus kategori terpakai, gagal di tengah: dibatalkan, transaksi tetap di kategori lama.
- Tidak dijalankan: HP, adb, Metro, expo-sqlite asli, mode pesawat.

### Kriteria
| Kriteria | Hasil |
|---|---|
| F-01.7 Ubah, hapus dengan konfirmasi, daftar mengikuti | Lulus (jest). Total belum ada (fase 2) |
| F-01.9 Tambah, ganti nama, hapus; transaksi pindah ke "Lainnya" | Lulus dengan temuan T1. "Lainnya" tidak bisa diganti nama (T5) |
| F-01.10 Nama kosong atau sama ditolak | Lulus untuk kosong dan beda huruf besar; celah di T4 |
| F-01.11 Tanpa internet | Belum diuji di HP |

### Temuan
Tidak ada temuan kritis.

| No | Tingkat | Kapan | File:baris | Langkah mengulang | Diharapkan | Terjadi |
|---|---|---|---|---|---|---|
| T1 | sedang | sekarang | `src/db/schema.ts:11`, `src/features/transaksi/category-picker.tsx:36-44` | Buat "Hobi". Di form pilih "Hobi", ketuk "Kelola", hapus "Hobi", tambah "Zakat", kembali, Simpan. Sama untuk form ubah | Pilihan kembali ke "Lainnya" | Id dipakai ulang (11 dan 11): "Zakat" terpilih sendiri dan transaksi tersimpan di "Zakat". Perbaikan: AUTOINCREMENT pada `categories.id` (seperti task 59) |
| T2 | sedang, dari kode, belum diukur | boleh ditunda, sebelum task 16 | `src/services/categories.ts:128`, `src/features/transaksi/use-transaction-list.ts:24` | Hapus kategori yang dipakai ribuan transaksi saat daftar sudah pernah dibuka | Selesai cepat | expo-sqlite mengirim kejadian per baris (`sqlite3_update_hook`), jadi daftar penuh bisa dibaca ulang sebanyak baris yang dipindah; layar bisa macet |
| T3 | ringan | boleh ditunda | `src/features/transaksi/category-picker.tsx:42` | Ubah transaksi, hapus kategorinya lewat "Kelola", kembali, tekan kembali tanpa mengubah apa pun | Keluar langsung | "Buang isian?" muncul (dirty = true) |
| T4 | ringan | boleh ditunda | `src/lib/category-name.ts:69-73` | (a) Ada "Kafé", tambah "Kafe"+U+200B+U+0301. (b) Tambah "Bel"+U+0430+"nja" (a Kiril). (c) Nama hanya U+0301. (d) Nama "Kelola" | Ditolak | Semua diterima. (a) karena tidak dinormalkan lagi setelah karakter tak tampak dibuang. (d) menghasilkan dua chip "Kelola" |
| T5 | ringan (keputusan) | sekarang, tanyakan Bos | `src/lib/category-types.ts:37` | L-09, lihat baris "Lainnya" | PRD matriks: ubah "ya", hanya hapus yang dikecualikan | Tidak ada tombol ubah; keputusan ini tidak tercatat di PROJECT.md |
| T6 | ringan (proses) | sekarang | `docs/PROGRESS.md` | Cari task 8 dan 9 | Tercatat | Tidak ada catatan |

Kecil, boleh ditunda: hitungan huruf nama kategori memakai UTF-16 (`category-name-dialog.tsx:70-71`), sedangkan validasi memakai titik kode, jadi satu emoji dihitung 2 di layar.

Komentar tersedia di fungsi dan komponen baru pada diff yang dibaca; tidak ada `console.log` atau `debugger` di `src/`.

## Langkah manual fase 1 (task 10, belum dijalankan di HP)

- M1 (F-01.1): tambah transaksi 25000 lalu "Simpan". Muncul "Transaksi disimpan" dan barisnya ada di tab Transaksi, "Hari ini".
- M2 (F-01.3): "Simpan" dengan nominal kosong. "Nominal wajib diisi" terlihat saat keyboard terbuka, juga dengan huruf diperbesar.
- M3 (F-01.4): pilih jam 1 jam ke depan dengan keyboard terbuka, "Simpan". Keyboard tertutup, pesan tanggal terlihat, tidak ada transaksi baru.
- M4 (F-01.10): di "Kelola kategori" tambah nama kosong, lalu ganti "Belanja" menjadi "tagihan". Pesan terlihat di atas keyboard, dialog tetap terbuka.
- M5 (F-01.11): mode pesawat, tutup penuh, buka lagi; catat, ubah, hapus transaksi dan tambah kategori. Paling bersih diuji dengan APK task 11.
- M6 (M-2): dari tombol tambah sampai "Transaksi disimpan" di bawah 10 detik.

## QA task 62 dan test task 10 (4c25ddb..HEAD), 2026-12-29

### Hasil uji
- `bash scripts/cek.sh`: `Test Suites: 33 passed, 33 total`, `Tests: 330 passed, 330 total`, `HASIL: SEMUA AMAN (4 pemeriksaan, 0 peringatan)`.
- `toAmountDigits` dijalankan langsung dengan script di luar repo (ditranspilasi dari `src/lib/money.ts`). Tidak ada test sementara di repo.
- Ketuk ganda, pergantian hari, teks lebar nol, gulir error: diperiksa dari kode dan test proyek yang lulus, tanpa skenario tambahan.
- Tidak dijalankan: HP, adb, Metro, expo-sqlite asli, keyboard asli, mode pesawat.

### Kriteria
| Kriteria | Hasil |
|---|---|
| F-01.3 Nominal kosong/0 ditolak | Lulus (jest) |
| F-01.4 Tanggal masa depan ditolak | Lulus (jest). Pesan terlihat di layar belum diuji di HP (M3) |
| F-01.11 Tanpa internet | Lulus di lapisan service (jest, `fetch`/XHR ditiru). Belum diuji di HP (M5) |
| Task 62: tempel "1.500,50" tidak jadi 150050 | Lulus. Celah lain di N1 dan N2 |
| Task 62: ketuk ganda satu form | Lulus (jest, navigator asli) |
| Task 62: "Hari ini" berganti setelah tengah malam | Lulus (jest, timer tiruan) |
| Task 62: toko lebar nol dianggap kosong | Lulus untuk simpan dan daftar. Data lama di detail: N5 |
| Task 62: pesan jam masa depan terlihat saat keyboard terbuka | Belum diuji (syarat task: dicek di HP) |

### Temuan
Tidak ada temuan kritis.

| No | Tingkat | Kapan | File:baris | Langkah mengulang | Diharapkan | Terjadi |
|---|---|---|---|---|---|---|
| N1 | sedang | sekarang | `src/lib/money.ts:61` | Tempel `1,500`, `1,500.50`, atau `Rp1,500,000` ke Nominal, "Simpan" | Ditolak, atau dibaca benar | Isian `1,` dan tersimpan Rp1. Test `money.test.ts` baris `['1,500.50', 1]` mengunci perilaku ini |
| N2 | sedang | sekarang | `src/lib/money.ts:83-87` | Tempel `Total 2 item Rp50.000`, `Rp50.000 12/12`, `Rp1500.50 (2x)`, atau `1500. 50` | Jumlah tidak pernah membesar | 250.000; 500.001.212; 1.500.502; 150.050 (angka terpisah digabung) |
| N3 | ringan, dari script | tunda, cek keyboard di HP | `src/lib/money.ts:58-64` | (a) Isi 1500000, taruh kursor sesudah "1", ketik `,`. (b) Ketik `15.000` satu per satu | Ketikan ditolak, angka lama utuh | (a) jadi `1,`, angka sesudahnya hilang. (b) jadi `15,` (Rp15) |
| N4 | ringan | tunda | `src/lib/money.ts:45-50` | Isian 1.500, blok semua, tempel `1.50` | 1 (sen dibuang) | 150, dikira hasil hapus |
| N5 | ringan | tunda | `src/features/transaksi/describe-detail.ts:23-24` | Buka detail data lama yang tokonya hanya U+200B | Baris "Toko" tidak tampil | Dari kode: baris tampil kosong |
| N6 | ringan | tunda | `src/lib/money.ts:80` | Tempel `25rb`, `1,5 juta`, `-5000` | Ditolak | 25; 1; 5000 |
| N7 | ringan (proses) | sekarang, sebelum PR | `docs/PROGRESS.md:4` | Baca "Status saat ini" | Task terbaru tercatat | Masih "Task 53 ... Berikutnya: task 6" |

Saran arah N1 dan N2 (bukan perbaikan): bila tempelan berisi lebih dari satu kelompok angka atau pemisah yang tidak cocok format Indonesia, pertahankan isi lama.

## QA task 11: build APK harian (f04c70c..HEAD), 2026-12-29

### Hasil uji
- `bash scripts/cek.sh`: `Test Suites: 35 passed, 35 total`, `Tests: 386 passed, 386 total`, `HASIL: SEMUA AMAN (4 pemeriksaan, 0 peringatan)`.
- Dijalankan tambahan: `findManifestProblems`, `findSignerProblem`, dan `isInsideFolder` dengan masukan teks buatan.
- **`tools/build-apk.js` tidak dijalankan.** Perintah uji (APK tiruan, keystore sekali pakai, prebuild/Gradle tiruan) ditolak izin. Path berspasi, keystore salah, kata sandi salah, pembersihan `dist/`, dan kegagalan di tengah build hanya ditinjau dari kode.
- Tidak dijalankan juga: prebuild, build, apksigner, aapt, adb, HP. Format keluaran aapt/apksigner asli belum dicocokkan.

### Kriteria
| Kriteria | Hasil |
|---|---|
| F-01.11 Tanpa internet (APK harian) | Belum diuji (APK belum ada) |
| Task 11: "Kefintrack" jalan tanpa komputer, keystore dicadangkan | Belum diuji |
| S-01 tiga izin ditolak pemeriksaan | Lulus di jest. Belum dibuktikan pada APK |
| S-02 kunci debug / identitas dev ditolak | Lulus di jest untuk fungsi pemeriksa. Belum pada APK |
| S-03 `dataExtractionRules` | Lulus di jest (plugin dan pemeriksa). Belum pada APK |
| Kata sandi tidak di argumen/log | Dari kode: tidak ada `--ks-pass` atau pembacaan sandi. Lihat Q3 |
| APK ditolak tidak tertinggal di `dist/` | Dari kode: dihapus lewat `finally`. Pengecualian Q2 |

### Temuan
Tidak ada temuan kritis. Tidak ada perintah di DEPLOY.md yang menghapus data aplikasi harian (satu-satunya `adb uninstall` menunjuk `.dev`).

| No | Tingkat | Kapan | File:baris | Langkah mengulang | Diharapkan | Terjadi |
|---|---|---|---|---|---|---|
| Q1 | sedang, dari kode | sekarang | `tools/build-apk.js:194-199,204-208`, `docs/DEPLOY.md` "Kembali ke development" | `npm run apk`, gagalkan sesudah prebuild (sandi salah), lalu `npm run android` tanpa prebuild | Diberi tahu bahwa `android/` sekarang production | Peringatan hanya muncul bila sukses. Build debug ber-id `id.kefintrack.app` bisa terpasang; bila APK harian belum ada di HP, data yang diisi di situ hanya bisa diganti APK asli lewat uninstall |
| Q2 | ringan, dari kode | boleh ditunda | `tools/build-apk.js:177-198` | Ctrl+C atau tutup terminal saat pemeriksaan APK; atau biarkan file sisa lalu gagalkan build | `dist/belum-diperiksa.apk` tidak ada | `finally` tidak jalan saat proses dimatikan, dan file sisa tidak dihapus di awal |
| Q3 | ringan, dugaan | sekarang (murah), uji di PowerShell | `tools/build-apk.js:171` | `npm run apk \| Tee-Object log.txt`, ketik sandi | Ditolak, atau sandi tetap tersembunyi | Hanya stdin yang dicek. Pada JDK 17, stdout yang dialihkan membuat Java tanpa console sehingga sandi diperkirakan tampil di layar |
| Q4 | sedang (aturan test) | sekarang, atau Bos setuju menunda | `tools/build-apk.js` | Cari test untuk `findKeystore`, `main`, pembersihan `dist/` | Ada test | Tidak ada; hanya nama script di `package.json` yang dites |
| Q5 | ringan, dari kode | boleh ditunda | `tools/build-apk.js:167-176` | Keystore bukan keystore, sandi/alias salah, atau dua kunci tanpa `KEFINTRACK_KEY_ALIAS` | Gagal cepat atau bisa ulang tanda tangan | Baru gagal sesudah build penuh; harus build ulang |
| Q6 | ringan | sekarang (dokumen) | `docs/DEPLOY.md` "Memasang", "Smoke test" | Naikkan `VERSION_CODE`, gagalkan build, salin perintah pasang | Versi baru yang terpasang | Nama file tertulis `kefintrack-1.0.0-1.apk`; APK lama tetap ada di `dist/` dan bisa terpasang |
| Q7 | ringan | sekarang (dokumen) | `docs/DEPLOY.md` "Latihan rollback" | Ikuti latihan (`VERSION_CODE` 2), lalu rilis dari main | Bisa dipasang | Tidak disuruh `git restore` atau menaikkan `VERSION_CODE` di main; main masih 1, ditolak `VERSION_DOWNGRADE` |
| Q8 | ringan | boleh ditunda | `tools/apk-checks.js:47-60,88-101` | Beri `findManifestProblems` manifest ber-`networkSecurityConfig`, atau skema tambahan berupa referensi `=@0x...` | Ditolak | Lolos (dijalankan). Isi file aturan cadangan juga tidak diperiksa. Belum ada sumber nyata di proyek |

Komentar tersedia di fungsi baru; tidak ada kode debug. Task antarmuka: tidak ada, DESIGN.md tidak berlaku.

## QA fase 2: Beranda, task 12-15 (main..1addeda), 2026-12-29

### Hasil uji
- `bash scripts/cek.sh`: `Test Suites: 46 passed, 46 total`, `Tests: 513 passed, 513 total`, `HASIL: SEMUA AMAN (4 pemeriksaan, 0 peringatan)`.
- Sisanya tinjauan kode, termasuk `PanResponder.js` (React Native 0.86.3) dan `useLiveQuery`.
- **Test tambahan QA tidak jalan:** perintah membuat dan menjalankan test sementara ditolak izin, tidak diulang lewat jalan lain. Tidak ada berkas sementara tertinggal.
- Tidak dijalankan: HP, adb, Metro, uji 10.000 transaksi (task 16).

### Kriteria
| Kriteria | Hasil |
|---|---|
| F-02.1 Total Harian/Mingguan/Bulanan/Tahunan | Lulus (jest). Mingguan di layar hanya lewat test fungsi rentang dan label |
| F-02.2 Geser periode | Tombol: lulus (jest). Usapan: **diperkirakan gagal untuk usapan biasa** (P1), tidak ada test komponennya |
| F-02.3 Grafik dan rincian = total | Lulus (jest, termasuk 8 kategori dan biaya) |
| F-02.4 Kosong `Rp0` + "Belum ada transaksi" | Lulus (jest) |
| F-02.5 Gagal baca + "Coba lagi", tanpa `Rp0` | Lulus (jest) |
| F-02.6 Nama awal "Bayu" | Lulus (jest) |
| F-02.7 Ganti nama, bertahan | Lulus (jest, pasang ulang). Tutup aplikasi sungguhan belum diuji |
| F-02.8 Nama kosong/spasi ditolak | Lulus (jest) |

Lulus di jest juga: ganti nama dan hapus kategori, gagal tulis nama, sapaan berganti jam 11.00, periode berjalan pindah saat tahun berganti, "Kurangi animasi". DESIGN L-04 dan L-14 cocok menurut kode (spanduk urutan 2 milik fase 5); tampilan di HP belum diuji. Komentar tersedia di fungsi baru; hanya `console.warn` berisi kode error, tidak ada kode debug.

### Temuan
Tidak ada temuan kritis.

| No | Tingkat | Kapan | File:baris | Langkah mengulang | Diharapkan | Terjadi |
|---|---|---|---|---|---|---|
| P1 | sedang, dari kode | **sekarang** (cek di HP) | `src/features/beranda/swipe-area.tsx:20-26` | Di Beranda, usap isi ke samping sekitar 1,5 cm (60-90 dp), atau jentik cepat | Periode berganti (ambang 48 dp) | `onResponderGrant` mengembalikan `dx`/`dy` ke 0 setelah direbut pada 48 dp, lalu saat dilepas diminta 48 dp **lagi**. Perlu total sekitar 96 dp atau lebih; usapan pendek atau cepat diam saja. Test hanya menguji `getSwipeStep` |
| P2 | ringan, dari kode | boleh ditunda (perlu keputusan) | `src/features/beranda/use-period-selection.ts:18-28` | Bulanan, tekan sebelumnya (November), pilih Harian atau Mingguan | Periode yang wajar, mis. berjalan bila memuat hari ini | Harian jadi 1 Nov; Mingguan jadi "26 Okt – 1 Nov 2026". PRD/DESIGN tidak mengatur |
| P3 | ringan, dari kode | boleh ditunda | `src/features/beranda/period-selection.ts` (`shiftAnchor`) | Bulanan sebelumnya, pilih Tahunan (2026, tahun berjalan), biarkan sampai 2027 | Ikut pindah ke 2027 | Jangkar 1 Nov masih tersimpan, tetap 2026 |
| P4 | ringan, dari kode | boleh ditunda (cek di HP) | `src/features/beranda/category-breakdown.tsx` (`CategoryRow`) | Total kategori `−Rp999.999.999.999`, huruf HP terbesar, lebar 360 dp | Nama dan jumlah terbaca | Jumlah tidak boleh mengecil atau turun baris, kolom nama diperkirakan tinggal sangat sempit |
| P5 | ringan, dari kode | boleh ditunda (masukkan ke task 16) | `src/features/beranda/use-period-report.ts:66-86` | Sisipkan ribuan transaksi (seed atau pulihkan) saat Beranda terpasang | Baca ulang sekali atau beberapa kali | Pendengar terpanggil per baris, tiap kali membaca total dan dua rincian secara sinkron; layar bisa membeku |

## Hasil ukur di HP fase 2 (task 16, build dev, 29 Des 2026)

10.001 transaksi. Baca daftar: **1.352 ms (lewat target 1 detik, task 63)**. Beranda bulan ini: 12 ms; tahun ini: 41 ms. Beranda tampil sekitar 1 detik setelah dibuka. Hapus 10.000 data uji: 851 ms; transaksi asli tetap ada.
Belum diukur: waktu tampil layar Transaksi setelah dibuka ulang, dan hapus kategori "Data uji" (task 64).

## QA fase 3, task 17-20 (30 Des 2026)

`bash scripts/cek.sh` sebelum uji: 63 suite, 683 test lulus, SEMUA AMAN. F-03.1 sampai F-03.8 lulus di jest; **belum ada yang diuji di HP**. Tidak ada temuan P1.

| No | Temuan |
|---|---|
| P2-1 | Data PIN hilang/rusak: "Buat PIN baru" membuka data tanpa verifikasi (sama dengan F3-01) |
| P3-1 | HP tidur lalu jam dimundurkan: aplikasi bisa tidak terkunci |
| P3-2 | Pindah aplikasi saat dialog biometrik saklar terbuka: isi tidak ditutupi |
| P3-3 | Ganti PIN, "Kembali" saat menyimpan: `onClose` terpanggil dua kali |
| P3-4 | Tombol Kembali Android di layar Lupa PIN tidak kembali ke layar PIN |
| P3-5 | Hapus data gagal sebagian: pesan "Data gagal dihapus" tidak sesuai keadaan |
| P3-6 | Tautan tak dikenal menampilkan "Unmatched Route" di luar gerbang kunci dan isian form hilang |
| P3-7 | Tautan `kefintrack:///` melepas form terisi tanpa dialog |

Wajib dicek di HP: urutan kunci terhadap sheet/dialog, tombol Kembali, dialog biometrik saat aplikasi ditinggal, pratinjau recents, hapus data.

## QA task 22, API key Gemini di Pengaturan (30 Des 2026)

`bash scripts/cek.sh`: 66 suite, 744 test lulus, "SEMUA AMAN (4 pemeriksaan, 0 peringatan)". **Belum diuji di HP.**

| Kriteria | Hasil |
|---|---|
| Task 22: simpan, buka lagi, masih ada dan tersembunyi | Lulus di jest (pasang ulang komponen, SecureStore tiruan). Tutup aplikasi sungguhan belum diuji |
| Task 22: key tidak muncul di log atau repo | Lulus (jest gagal tulis, baca kode, pemindai rahasia) |
| PRD: key terenkripsi, tidak ikut backup | Dari kode: SecureStore, `allowBackup=false`. Tidak diuji di HP |
| Hapus data ikut menghapus key | Lulus di jest |
| F-04.9 pesan error "Tes API key" | **Belum bisa diuji**, tombol "Tes" ada di task 23. Task 22 hanya menolak key kosong saat "Simpan" (lulus di jest) |
| DESIGN L-14 | Isian, tombol lihat, "Simpan" cocok menurut kode; "Tes API key" task 23 |

Uji tambahan: hanya regex pembersih yang dijalankan di memori (`node -e`). Probe komponen (ketuk berulang, key sangat panjang, ketik saat menyimpan) tidak dijalankan karena izin perintahnya ditolak; hasil di bawah yang bertanda "dari kode" belum dibuktikan.

### Temuan

Tidak ada temuan kritis.

| No | Tingkat | Kapan | Langkah mengulang | Diharapkan | Terjadi |
|---|---|---|---|---|---|
| T22-1 | sedang (dijalankan: regex) | **sekarang** | Simpan key yang memuat U+200E, U+00AD, U+202C, U+2066, U+0000, tanda kutip pintar, atau emoji (`src/lib/validate-api-key.ts`) | Dibuang atau ditolak | Diterima dan "API key disimpan"; isian berisi U+200E saja juga dianggap terisi. Perkiraan untuk task 23: karakter non-ASCII membuat header `fetch` gagal dan bisa terbaca sebagai "butuh internet". Usul: hanya terima ASCII yang tampak |
| T22-2 | ringan (dari kode) | **sekarang** (murah) | Ketuk mata, pindah menu lalu kembali, atau tinggalkan aplikasi 1 menit lalu buka kunci | Tersembunyi lagi | `isRevealed` tidak pernah direset selain oleh "Simpan"; tab dan isi di balik kunci tetap terpasang, jadi key tetap terlihat |
| T22-3 | ringan (dari kode) | task 23 | Isian sudah fokus, ketuk lagi di dalam teks tersembunyi, lalu tempel | Key lama terganti | `selectTextOnFocus` hanya bekerja saat mulai fokus; tempelan bisa tersisip ke key lama dan tersimpan. Hal sama untuk `"..."` atau `GEMINI_API_KEY=...` (dijalankan: diterima). "Tes API key" akan menangkapnya |
| T22-4 | ringan (dari kode) | boleh ditunda | Tekan "Simpan", ubah isian sebelum penulisan selesai | Ketikan baru tetap | `use-api-key-form.ts` `setValue(cleanApiKey(value))` menimpa dengan nilai lama |
| T22-5 | ringan (dari kode) | boleh ditunda | Tempel teks sangat panjang (mis. satu dokumen), "Simpan" | Ditolak atau dibatasi | Tidak ada `maxLength` maupun batas di validasi |
| T22-6 | ringan (dari kode) | boleh ditunda | `getItemAsync` selalu melempar (entri rusak) | Key bisa diisi ulang | Isian diganti "Coba lagi" terus; key baru tidak bisa dimasukkan |
| T22-7 | ringan (dari kode) | boleh ditunda | Hapus data gagal sebagian (`ERASE_INCOMPLETE`), lalu masuk dengan PIN lama, buka Pengaturan | Isian sesuai SecureStore | Isian lama di memori tetap tampil dan bisa disimpan ulang |

Celah test: kunci ketuk ganda (`isSaveLocked`) belum punya test. API.md bagian 3 belum mencatat error `getApiKey` (`DB_READ_FAILED`) dan `setApiKey` (`KEY_MISSING`, `DB_WRITE_FAILED`).

Wajib dicek di HP: simpan lalu tutup aplikasi penuh; tempel dari AI Studio; tombol mata (huruf dan posisi kursor); keyboard tidak menutupi isian dan "Simpan"; menu bawah saat keyboard terbuka.

### Verifikasi ulang task 22 (30 Des 2026)

`bash scripts/cek.sh`: 66 suite, 764 test lulus, "SEMUA AMAN (4 pemeriksaan, 0 peringatan)". Belum diuji di HP.

| No | Status |
|---|---|
| T22-1 | **Selesai.** Hanya ASCII tampak yang diterima; karakter tak tampak saja = `KEY_MISSING`, disisipkan atau kutip pintar = `KEY_INVALID`, key lama tetap (test) |
| T22-2 | **Selesai di jest.** Tersembunyi setelah kehilangan fokus dan saat tertutup kunci (`use-reveal.ts`). Pindah menu memakai `useFocusEffect` tiruan, jadi cek juga di HP |
| T22-3 s.d. T22-7 | Masih terbuka (ringan). Di T22-3, kutip pintar sekarang ditolak; kutip lurus dan `GEMINI_API_KEY=...` masih diterima |
| T22-8 (baru, ringan) | Boleh ditunda. Simpan key berkarakter salah menampilkan "API key salah atau ditolak Gemini" padahal Gemini belum dihubungi; DESIGN belum punya teks khusus format |

Regresi: tidak ditemukan. `readSecure`/`writeSecure` pindah ke `src/services/secure-store.ts` dengan isi sama; test kategori hanya menambah tiruan `useFocusEffect`. `docs/API.md` sudah mencatat error `getApiKey`/`setApiKey`. Test kunci ketuk ganda masih belum ada.

## QA task 23, klien Gemini dan "Tes API key" (30 Des 2026)

`bash scripts/cek.sh`: 68 suite, 804 test lulus, "SEMUA AMAN (4 pemeriksaan, 0 peringatan)". Tidak ada panggilan ke API sungguhan. **Belum diuji di HP dan belum dengan key asli.**

| Kriteria | Hasil |
|---|---|
| F-04.8 key diterima, tampil pesan berhasil | Lulus di jest (`fetch` tiruan) |
| F-04.9 key kosong, tidak sesuai, tanpa internet, kuota | Lulus di jest |
| F-04.9 tidak ada jawaban 30 detik | Lulus di jest tingkat service; tampilan pesan `TIMEOUT` di layar tidak punya test |
| F-04.6 bagian "saat scan" (kamera, key, kuota, 30 detik) | **Belum bisa diuji** (task 24-25) |
| API.md bagian 5: URL, header, timeout, peta status | Lulus di jest dan cocok menurut kode |
| DESIGN L-14 dan bagian 7: teks, "Mengetes...", tombol lanjutan | Cocok menurut kode. "Periksa API key" (memindah fokus) tidak punya test |
| Key tidak di URL, badan, atau log | Lulus (jest, baca kode) |

Kasus tidak normal yang sesuai harapan: ketuk ganda saat tes (test), 400/401/403/404/429/500/503 (test), badan error bukan JSON atau bentuk aneh menjadi `UNKNOWN` (test dan baca kode), tes gagal tidak menimpa key lama (test), mengetik satu per satu tidak terkena aturan tempel (dijalankan di memori).

### Temuan

Tidak ada temuan kritis.

| No | Tingkat | Kapan | Langkah mengulang | Diharapkan | Terjadi |
|---|---|---|---|---|---|
| T23-1 | sedang (fungsi dijalankan di memori) | **sekarang** | Isian tersembunyi berisi draf pendek, mis. `AIza` atau `A`. Pilih semua (fokus ulang), tempel key utuh. Atau: ketik `AIza`, lalu tempel sisanya | Key utuh 39 huruf | `replaceOnPaste` membuang awalan: 39 menjadi 35 atau 38 huruf, tanpa tanda. "Simpan" menyimpan key rusak. Usul: terapkan hanya bila isi lama sepanjang key (mis. `previous.length >= 20`), dan tambahkan test |
| T23-2 | ringan (dari kode, tidak direproduksi) | boleh ditunda, murah | Tes sedang berjalan, aplikasi terkunci, "Lupa PIN", hapus data, lalu Gemini menjawab 200 | Key tetap terhapus | `test()` tetap memanggil `persist` walau komponen sudah dilepas, jadi key tertulis lagi. Peluang sangat kecil karena batas 30 detik |
| T23-3 | ringan (dari kode) | boleh ditunda | Tekan "Tes", pindah menu atau kunci aplikasi sebelum jawaban datang | Hasil terlihat saat kembali | Key tetap disimpan; pesan berhasil hanya toast, jadi hilang bila tertutup kunci. `Keyboard.dismiss` bisa menutup keyboard di layar lain |
| T23-4 | ringan (dari kode) | boleh ditunda | Gemini menerima key, penulisan SecureStore gagal | Jelas bahwa key sah tetapi belum tersimpan | Hanya "Gagal menyimpan. Coba lagi."; pesan berhasil F-04.8 tidak tampil |
| T23-5 | ringan (dari kode) | boleh ditunda | Gemini menjawab 404 (model diganti) atau 5xx | Penyebab disebut (F-04.9) | "Gagal. Coba lagi." (sesuai API.md; DESIGN tidak punya teks khusus) |

Catatan keputusan: "Tes API key" yang berhasil langsung menyimpan isi isian. Ini tertulis di API.md, tetapi toast tidak menyebut "disimpan". Bila ini keputusan Bos, catat di PROJECT.md.

Wajib dicek di HP: key asli benar dan salah, mode pesawat, tempel dari AI Studio saat tersembunyi (isi dan posisi kursor), tombol "Periksa API key" memunculkan keyboard.

### Verifikasi ulang task 23 (30 Des 2026)

`bash scripts/cek.sh`: 68 suite, 808 test lulus, "SEMUA AMAN (4 pemeriksaan, 0 peringatan)". Belum diuji di HP.

| No | Status |
|---|---|
| T23-1 | **Selesai.** Isi lama di bawah 20 karakter tidak lagi diganti; ketiga kasus laporan punya test |
| T23-2 | **Selesai.** `runTest` bernilai `false` bila komponen sudah dilepas, jadi key tidak ditulis lagi (test lepas komponen sebelum jawaban) |
| T23-3 s.d. T23-5 | Masih terbuka (ringan) |
| T23-6 (baru, ringan, dari kode) | Boleh ditunda. Isian berisi key terpotong 20 karakter atau lebih, pilih semua, tempel key utuh yang diawali teks sama dan minimal 20 karakter lebih panjang: awalannya ikut terbuang. Hanya mungkin untuk key panjang; "Tes API key" akan menolaknya |

Regresi: tidak ditemukan. Nama model pindah ke `src/constants/gemini.ts` (URL tetap). Catatan keputusan simpan otomatis sudah tercatat di PROJECT.md (Bos).

## QA task 24, kamera dan pengecilan foto (30 Des 2026)

`bash scripts/cek.sh`: 70 suite, 832 test lulus, "SEMUA AMAN (4 pemeriksaan, 0 peringatan)". **Belum diuji di HP**; kamera, file system, dan pengecil foto semuanya tiruan. APK tidak dibangun.

| Kriteria | Hasil |
|---|---|
| F-04.1 bagian memotret dari aplikasi | Lulus di jest. Ukuran dan kualitas asli hasil foto belum diuji. Pengisian form task 25 |
| F-04.6 izin kamera ditolak: penyebab tampil, tidak ada data tersimpan | Lulus di jest. Bagian key, kuota, 30 detik saat scan: task 25 |
| Task 24: ditolak menampilkan "Buka pengaturan HP" | Lulus di jest |
| DESIGN L-10: bingkai, petunjuk, tutup, tombol potret 72, "Membaca nota...", "Batal" | Cocok menurut kode, kecuali T24-3 |
| API.md photos: 1280 px, JPEG 70%, asli dihapus | Lulus di jest (tiruan) |

Diperiksa menurut kode atau test, tanpa temuan: izin tidak bisa diminta lagi; izin diberikan dari pengaturan; kamera dan dialog izin tidak muncul selama terkunci (test); batal dan tutup saat diproses membuang hasil (test batal); ketuk ganda potret (`isBusy`); gagal simpan menampilkan "Coba lagi" dan foto asli dihapus. Penyapuan hanya jalan saat aplikasi dimulai, menghapus `cache/Camera` dan `cache/ImageManipulator` (nama folder cocok dengan sumber native), jadi tidak ada file yang sedang dipakai. Task 26 wajib menyimpan foto permanen di luar kedua folder itu. Deeplink `/kamera` berada di dalam `LockGate`, tidak melewati PIN (belum ada test khusus). Manifest pustaka `expo-camera` hanya `CAMERA`, mikrofon tidak ditambahkan menurut plugin; manifest gabungan tidak saya periksa. `expo-file-system` mendeklarasikan izin penyimpanan lama, diblokir hanya di production.

### Temuan

Tidak ada temuan kritis. Semua dari membaca kode, belum direproduksi.

| No | Tingkat | Kapan | Langkah mengulang | Diharapkan | Terjadi |
|---|---|---|---|---|---|
| T24-1 | sedang | **sekarang** | Ketuk "Potret" segera saat kamera baru tampil (juga setelah buka kunci atau "Coba lagi") | Menunggu kamera siap | Tidak memakai `onCameraReady` (diwajibkan dokumentasi `expo-camera`). Di Android `imageCaptureUseCase?.takePicture` yang masih kosong tidak pernah menjawab: "Membaca nota..." terus sampai "Batal"; atau gagal |
| T24-2 | ringan | **sekarang** (murah) | Tutup aplikasi, buka `kefintrack://kamera`, masukkan PIN, tekan "Tutup" atau "Kembali" | Ke Beranda | `router.back()` tanpa `canGoBack()` (`camera-screen.tsx`), tombol diam. Pola `ganti-pin.tsx` sudah menanganinya. Ketuk ganda "Tutup" juga bisa memundurkan dua langkah |
| T24-3 | ringan | task 25 (wajib di sana) | Ketuk "Potret", lihat selama "Membaca nota..." | Foto diam (DESIGN L-10) | Kamera tetap hidup selama `processing`; foto baru diam setelah selesai, tanpa "Membaca nota..." |
| T24-4 | ringan | boleh ditunda | Potret dan "Batal" berulang kali di HP | Memori stabil | Objek `context` dan `image` dari `ImageManipulator` tidak di-`release()`; bitmap besar menunggu GC |
| T24-5 | ringan | boleh ditunda | Pembacaan izin kamera gagal | Ada pesan dan jalan keluar | Layar gelap kosong tanpa tombol; hanya tombol Kembali Android |

Wajib dicek di HP: **bangun ulang aplikasi Dev lebih dulu** (tiga modul native baru, APK lama diperkirakan gagal saat dibuka); izin ditolak dua kali lalu diberikan dari pengaturan; pindah aplikasi saat dialog izin dan saat "Membaca nota..." (lebih dari 1 menit juga); orientasi dan sisi terpanjang foto; isi cache setelah batal dan setelah tutup paksa.

### Verifikasi ulang task 24 (30 Des 2026)

`bash scripts/cek.sh`: 70 suite, 842 test lulus, "SEMUA AMAN (4 pemeriksaan, 0 peringatan)". Belum diuji di HP.

| No | Status |
|---|---|
| T24-1 | **Selesai di jest.** "Potret" nonaktif sampai `onCameraReady`, dan dicabut lagi setiap kamera dilepas (kunci, foto diam, gagal). `onCameraReady` tiruan, jadi pastikan di HP tombolnya memang menjadi aktif |
| T24-2 | **Selesai** untuk tautan langsung (`canGoBack`, selain itu ke Beranda). Ketuk ganda "Tutup" tidak diubah (ringan, boleh ditunda) |
| T24-3 | Masih terbuka, task 25 |
| T24-4 | **Selesai.** `context` dan kedua hasil render di-`release()`, juga saat gagal (test) |
| T24-5 | **Selesai.** Selama izin dibaca ada tombol tutup; gagal baca atau minta menampilkan "Coba lagi" (test). `getPermission` dan `requestPermission` dari `expo-modules-core` stabil antar render (dari kode), jadi efeknya tidak berputar |

Regresi: tidak ditemukan.

## QA task 25, scan nota menjadi isi form (30 Des 2026)

`bash scripts/cek.sh`: 73 suite, 927 test lulus, "SEMUA AMAN (4 pemeriksaan, 0 peringatan)". Tidak ada panggilan API sungguhan. **Belum diuji di HP atau dengan Gemini asli.**

| Kriteria | Hasil |
|---|---|
| F-04.1 form terisi total, toko, tanggal, keterangan | Lulus di jest (jawaban tiruan). Ketepatan membaca nota asli belum diuji |
| F-04.2 periksa, "Simpan", tidak ada yang tercatat sebelumnya | Lulus di jest untuk pengeluaran dan tanpa simpan otomatis. "Bersama fotonya" menunggu task 26 (`photoFile: null`) |
| F-04.4 tanpa internet: pesan dan tombol catat manual | Pesan dan tombol lulus di jest; waktunya berbeda dari PRD (T25-2) |
| F-04.5 bukan nota / total tidak terbaca | Lulus di jest |
| F-04.6 key kosong/salah, kuota, 30 detik; tidak ada data tersimpan | Lulus di jest; izin kamera sudah di task 24 |
| Keputusan Bos (PROJECT.md): error server lain menampilkan "Gagal. Coba lagi." | **Gagal** (T25-1) |
| DESIGN L-07/L-10/bagian 7 | Cocok menurut kode |

Tanpa temuan (test atau baca kode): total negatif, desimal, teks "Rp52.000", terlalu besar; tanggal tidak sah, sebelum 2000, masa depan; teks panjang dan emoji terpotong; `candidates` kosong atau diblokir; properti tambahan (termasuk kategori) diabaikan, kategori jadi "Lainnya"; batal, terkunci, dan keluar saat menunggu memutus permintaan dan membuang foto; jawaban lama tidak menimpa percobaan baru; ketuk ganda "Potret", "Coba lagi", "Simpan" (dari kode); foto asli dan sementara dibuang di semua jalur, sisanya disapu saat aplikasi dibuka; key hanya di header, log hanya kode error.

### Temuan

Tidak ada temuan kritis.

| No | Tingkat | Kapan | Langkah mengulang | Diharapkan | Terjadi |
|---|---|---|---|---|---|
| T25-1 | sedang (test yang ada membuktikan perilakunya) | **sekarang** | Gemini menjawab 500, 503, atau 404 saat scan | "Gagal. Coba lagi." (keputusan Bos 30 Des) | Form kosong "Total tidak terbaca. Isi sendiri atau foto ulang.", tanpa "Coba lagi" (`src/services/scan.ts`, blok `catch`). API.md baris "lainnya" juga masih menyebut total dikosongkan. Catatan: 2xx bukan JSON tidak melempar, jadi membuang `catch` itu cukup untuk memisahkan keduanya; test terkait perlu disesuaikan |
| T25-2 | ringan | perlu keputusan Bos | Mode pesawat, "Scan nota" | PRD F-04.4: pesan saat memilih scan | Baru muncul setelah memotret |
| T25-3 | ringan (dari kode, test) | perlu keputusan Bos | Saat "Membaca nota...", pindah aplikasi sebentar lalu kembali | Ada penjelasan atau hasil tetap ada | Scan dibatalkan diam-diam, kembali ke kamera, harus memotret ulang (kuota bisa terpakai dua kali) |

Wajib dicek di HP: nota asli (total, tanggal dd/mm), skema diterima Gemini (400 karena skema akan tampak sebagai error umum), keyboard nominal saat total kosong, "Isi di Pengaturan", tombol Kembali Android pada form hasil scan.

### Verifikasi ulang task 25 (30 Des 2026)

`bash scripts/cek.sh`: 73 suite, 935 test lulus, "SEMUA AMAN (4 pemeriksaan, 0 peringatan)". Belum diuji di HP atau dengan Gemini asli.

| No | Status |
|---|---|
| T25-1 | **Selesai.** Blok `catch` di `scan.ts` dibuang; 400 non-key, 404, 500, 503 menjadi `UNKNOWN` ("Gagal. Coba lagi." dan "Coba lagi"), 2xx rusak tetap membuka form kosong (test). API.md sudah disesuaikan |
| T25-2, T25-3 | Masih terbuka (ringan, perlu keputusan Bos) |

Regresi pemecahan `use-scan-session.ts`: tidak ditemukan. Urutan efek, kunci ketukan ganda, nomor percobaan, pembatalan permintaan, dan pembuangan foto sama dengan sebelumnya (baca kode, test lulus).

Tambahan: **T25-2 ditutup.** Bos memutuskan pesan "butuh internet" muncul setelah memotret; PRD F-04.4 sudah disesuaikan (PROJECT.md 30 Des), jadi F-04.4 **lulus** di jest. Yang masih terbuka hanya T25-3.

## QA task 26, simpan dan lihat foto, peringatan ganda (30 Des 2026)

`bash scripts/cek.sh`: 75 suite, 968 test lulus, "SEMUA AMAN (4 pemeriksaan, 0 peringatan)". File system tiruan. **Belum diuji di HP.**

| Kriteria | Hasil |
|---|---|
| F-04.2 pengeluaran tersimpan bersama fotonya, tidak ada yang tercatat sebelum "Simpan" | Lulus di jest |
| F-04.3 foto bisa dilihat di detail | Lulus di jest (tampil, layar penuh, tutup, "Foto tidak ditemukan"). Cubit hanya diuji sebagai hitungan |
| F-04.7 peringatan ganda, "Tetap simpan" / "Batal" | Lulus di jest, hanya untuk hasil scan (keputusan Bos) |
| API.md transactions dan photos | Cocok menurut kode |

Tanpa temuan (test atau baca kode): gagal salin atau gagal tulis database tidak meninggalkan foto; hapus transaksi menghapus baris lalu fotonya, gagal hapus baris mempertahankan foto; hapus kategori dan ubah transaksi tidak menyentuh foto; hapus data: gagal hapus folder foto memberi `ERASE_INCOMPLETE`, PIN tetap, bisa diulang; ketuk ganda "Simpan" dan "Tetap simpan" tertahan kunci ref; ganda dibandingkan menurut jenis, nominal, dan hari zona HP, tanpa biaya; nama file seperti `../x` ditolak `findPhoto` dan `deletePhoto`; dialog ganda dan penampil foto memakai `visible={... && !isCovered}` sehingga tidak tampil di atas layar kunci.

### Temuan

Tidak ada temuan kritis atau sedang. **Tidak ada yang wajib diperbaiki sekarang.** Semua dari membaca kode, belum direproduksi.

| No | Tingkat | Kapan | Langkah mengulang | Diharapkan | Terjadi |
|---|---|---|---|---|---|
| T26-1 | ringan | boleh ditunda | Penyimpanan HP penuh (atau foto sementara dibersihkan sistem), "Simpan" hasil scan | Penyebab jelas, atau bisa simpan tanpa foto | Hanya "Gagal menyimpan. Coba lagi."; form hasil scan tidak bisa disimpan sama sekali, isian harus diketik ulang lewat catat manual |
| T26-2 | ringan | boleh ditunda | Aplikasi mati di antara salin foto dan tulis baris, atau di antara hapus baris dan hapus file; atau hapus file gagal | Tidak ada file yatim | File tertinggal di `receipts/` tanpa pembersih; baru hilang lewat "Hapus data" |
| T26-3 | ringan (celah test) | task 27 | - | Ada test penampil foto tersembunyi saat terkunci | Belum ada; perlindungannya hanya terlihat di kode |

Wajib dicek di HP: foto tetap ada setelah aplikasi ditutup dan diperbarui; cubit dan geser di layar penuh, tombol tutup dan ikon status bar terbaca; tombol Kembali Android menutup penampil; kunci aplikasi saat penampil dan dialog ganda terbuka; "Hapus data" benar-benar mengosongkan folder foto.
