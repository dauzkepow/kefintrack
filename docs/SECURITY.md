# Pemeriksaan keamanan fase 1

Oleh Memeng, 2026-12-29, branch `task/fase1-catat-manual`. Bagian keamanan task 11.

Cara periksa: baca kode, manifest hasil build **debug** yang sudah ada di `android/`, sumber dependensi, seluruh riwayat git (30 commit), dan `npm audit`. **Tidak** menjalankan prebuild, build, adb, atau Metro. APK release belum ada, jadi semua hal tentang APK harian harus dicek ulang setelah dibangun.

Label: **Terbukti** = terlihat di file atau keluaran perintah. **Dugaan** = kesimpulan yang belum diuji.

## Ringkasan

| No | Tingkat | Temuan | Wajib sebelum APK harian |
|---|---|---|---|
| S-01 | Sedang | Tiga izin tidak perlu akan ikut ke APK harian | **Ya** |
| S-02 | Tinggi | Jalur build bisa menghasilkan APK harian berkunci debug atau beridentitas dev | **Ya** |
| S-03 | Sedang | Transfer antar-HP (Android 12+) | Ditutup di konfigurasi; cek di APK harian |
| S-04 | Rendah | Aplikasi lain atau situs bisa membuka layar lewat tautan | Tidak (wajib di task kunci, fase 3) |
| S-05 | Rendah | Layar `_sitemap` dan "Unmatched Route" bawaan ikut ke release | Tidak |
| S-06 | Rendah | Dependensi rentan | Tidak |

Tidak ada temuan kritis.

## Temuan

### S-01 (Sedang) Izin tidak perlu. WAJIB
- **Lokasi:** `app.config.ts:45-50` (tidak ada `blockedPermissions`); `android/app/src/main/AndroidManifest.xml:3-6`; `node_modules/expo-file-system/android/src/main/AndroidManifest.xml:3-4`.
- **Terbukti:** `SYSTEM_ALERT_WINDOW`, `READ_EXTERNAL_STORAGE`, dan `WRITE_EXTERNAL_STORAGE` ada di manifest utama dan manifest gabungan debug. Dua izin penyimpanan juga dibawa pustaka `expo-file-system`, jadi menghapusnya dengan tangan dari manifest tidak cukup.
- **Dugaan:** ketiganya ikut ke APK release (belum dibangun).
- **Dampak:** `SYSTEM_ALERT_WINDOW` membolehkan aplikasi menggambar di atas aplikasi lain (bila diaktifkan pengguna). Aplikasi keuangan tidak memerlukannya. Izin penyimpanan (hanya berlaku sampai Android 12L) membuka akses ke file bersama tanpa guna.
- **Saran:** di `createConfig`, hanya untuk production, isi `android.blockedPermissions` dengan ketiga nama lengkap (`android.permission.…`). Varian dev tetap memilikinya untuk menu dev. Tambah test di `__tests__/app-config.test.ts` untuk kedua varian.
- **Bukti lulus:** `aapt dump permissions <apk>` tidak memuat ketiganya.
- **Izin lain:** `INTERNET` dan `VIBRATE` boleh tetap (internet dibutuhkan fase berikutnya). `ACCESS_NETWORK_STATE` dan `CHANGE_WIFI_MULTICAST_STATE` di build debug berasal dari alat dev; menurut `build.gradle` pustakanya tidak ikut release selama `expo.devlauncher.configureInRelease` tidak diaktifkan (dugaan, cek dengan perintah yang sama).

### S-02 (Tinggi) APK harian bisa salah tanda tangan atau salah identitas. WAJIB
- **Lokasi:** `android/app/build.gradle` (`namespace 'id.kefintrack.app.dev'`; `buildTypes.release` memakai `signingConfigs.debug`); `docs/DEPLOY.md` (langkah APK belum ada).
- **Terbukti:** folder `android/` saat ini hasil prebuild varian dev, dan release bawaan template ditandatangani kunci debug yang kata sandinya umum (`android`).
- **Dampak:** APK harian berkunci debug bisa ditimpa APK buatan siapa pun yang punya kunci yang sama, lalu data keuangan terbaca. Mengganti kunci sesudahnya memaksa uninstall, data hilang. Build dari folder dev juga menghasilkan identitas dev.
- **Saran untuk script `apk` dan DEPLOY.md:**
  1. `APP_VARIANT=production` dipasang untuk `expo prebuild --clean` **dan** tetap terpasang saat Gradle membundel.
  2. Keystore di luar repo, kata sandi tidak ditulis di script (biarkan `apksigner` bertanya). Cadangkan keystore.
  3. Tanda tangani ulang dengan `apksigner`, lalu pastikan `apksigner verify --print-certs` **bukan** `CN=Android Debug`.
  4. Periksa APK: package `id.kefintrack.app`, skema `kefintrack` saja, tanpa `debuggable`, tanpa `usesCleartextTraffic="true"`, `allowBackup="false"`, izin sesuai S-01.
  5. Sesudah selesai, hapus env `APP_VARIANT` dan jalankan prebuild dev lagi bila perlu.

### S-03 (Sedang) Transfer antar-HP. DITUTUP DI KONFIGURASI

**Status 2026-12-29:** Bos memutuskan data tidak boleh ikut tersalin saat pindah HP. `plugins/with-data-extraction-rules.js` memasang `android:dataExtractionRules` yang mengecualikan semua domain (termasuk penyimpanan terlindung perangkat, `device_*`) pada `cloud-backup` dan `device-transfer`, di kedua varian. `allowBackup` tetap `false`. Dijaga test, dan `npm run apk` menolak APK tanpa atribut itu (isi file aturannya tidak diperiksa script). Belum diuji: APK bertanda tangan dan perilaku pindah data di Infinix.

Temuan awal (sebelum ditutup):

- **Lokasi:** `app.config.ts:48`; manifest tidak punya `android:dataExtractionRules`.
- **Terbukti:** `allowBackup="false"` ada; aturan ekstraksi data tidak ada.
- **Dugaan:** menurut dokumentasi Android, pada Android 12+ `allowBackup=false` mematikan cadangan awan tetapi sebagian pabrikan tetap menyalin data saat pindah HP. Belum diuji di Infinix.
- **Dampak:** database transaksi (tidak dienkripsi) bisa ikut tersalin ke HP lain oleh orang yang memegang HP dalam keadaan terbuka.
- **Saran:** config plugin kecil yang menambah `res/xml/data_extraction_rules.xml` dan atributnya, mengecualikan `cloud-backup` **dan** `device-transfer` untuk domain `root`, `file`, `database`, `sharedpref`, `external`. Domain `file` penting: database expo-sqlite disimpan di `files/SQLite/`, jadi mengecualikan `database` saja tidak cukup.
- **Keputusan Bos:** bila ditutup, pindah HP tidak membawa data, dan backup Drive baru ada di fase 6. Catat keputusannya di `docs/PROJECT.md`.

### S-04 (Rendah) Tautan dari aplikasi lain
- **Lokasi:** `app.config.ts:44` (skema `kefintrack`); `src/app/transaksi-form.tsx`, `src/app/transaksi/[id].tsx`, `src/app/kategori.tsx`.
- **Terbukti:** skema bisa dipanggil aplikasi mana pun, jadi `kefintrack://transaksi/3`, `kefintrack://transaksi-form?id=3`, dan `kefintrack://kategori` akan membuka layar itu. Parameter hanya `id` (disaring `parseTransactionId`) dan `type` (hanya `income`/`expense`). Tidak ada parameter yang menyimpan, mengisi, atau menghapus data; itu tetap butuh ketukan pengguna.
- **Dampak:** pemanggil tidak bisa membaca data, hanya memunculkannya di layar. Saat kunci aplikasi ada, ini jalan potong bila kunci tidak menutup semua rute.
- **Saran:** fase 3: gerbang kunci dipasang di atas `Stack` di `src/app/_layout.tsx` (seperti `DatabaseGate`), dengan test tautan saat terkunci (sudah ada di task uji kunci).

### S-05 (Rendah) Layar bawaan router
- **Lokasi:** plugin `expo-router` di `app.config.ts:53`.
- **Terbukti:** opsi `sitemap` tidak dimatikan; layar "Unmatched Route" bawaan menautkan ke `/_sitemap`.
- **Dampak:** tautan ngawur menampilkan layar berbahasa Inggris berisi daftar rute. Tidak memuat data keuangan.
- **Saran:** `['expo-router', { sitemap: false }]` dan layar `+not-found` sendiri (bisa jadi task terpisah).

### S-06 (Rendah) Dependensi
- **Terbukti:** `npm audit` 20 (11 tinggi, 9 sedang); `npm audit --omit=dev` 11 (6 tinggi, 5 sedang). Paket yang relevan:

| Paket | Asal | Nyata di APK? |
|---|---|---|
| `decode-uri-component` 0.2.2 (tinggi, DoS) | `expo-router` > `query-string` | Mungkin ikut bundel. Dugaan: tautan rusak bisa membuat aplikasi macet sesaat; data tidak bocor. Belum diuji |
| `css-select`/`domutils` (tinggi, DoS) | `react-native-svg` | Hanya lewat `react-native-svg/css`, yang tidak diimpor `src/` |
| `node-forge`, `minimatch`, `@expo/fingerprint` | alat build Expo | Tidak (hanya di komputer build) |
| `esbuild`, `parse5`, dll. | alat dev dan test | Tidak |

- **Saran:** jangan `npm audit fix --force` (menurunkan Expo ke 52). `npm audit fix` biasa untuk `node-forge` boleh sebagai task `chore`; sisanya tunggu pembaruan Expo dan cek lagi di task 51.

## Yang sudah aman (terbukti)

- **Log:** hanya `console.warn` berisi kode error (9 tempat di `src/features/`). Tidak ada nominal, toko, catatan, atau pesan asli SQLite. Logger Drizzle tidak dinyalakan. Log native di APK release belum diperiksa.
- **Rahasia:** tidak ada pola API key, private key, atau kata sandi di riwayat git; tidak pernah ada file `.env` atau keystore yang dilacak. `android/` dan keystore diabaikan `.gitignore`.
- **SQL injection:** semua query lewat Drizzle berparameter; `execSync` hanya berisi teks tetap.
- **Input:** jenis kategori dan `categoryId` diperiksa di service; tidak ada WebView, jadi XSS dan CSRF tidak berlaku.
- **Jaringan:** `src/` tidak punya panggilan jaringan; `expo-updates` dimatikan di manifest.
- **Cadangan awan:** `allowBackup=false` di kedua varian dan dijaga test.

Tidak berlaku di fase 1: login, sesi, hak akses, upload file, CORS, header server (tidak ada server). Kunci aplikasi (F-03) belum ada sampai fase 3: **selama itu siapa pun yang memegang HP terbuka bisa membaca seluruh catatan**. Database juga tidak dienkripsi dan hanya dilindungi sandbox Android serta kunci layar HP.

## Usulan untuk task 11

S-03 sudah disetujui dan dikerjakan. Daftar file task 11 perlu ditambah `app.config.ts`, `__tests__/app-config.test.ts`, dan (bila S-03 disetujui) file config plugin. Urutan: S-01, S-03, lalu S-02 (build, tanda tangan, verifikasi). Setelah APK jadi, pemeriksaan APK (izin, manifest, sertifikat) dicatat di bagian ini.
