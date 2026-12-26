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
