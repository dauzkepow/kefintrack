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

# Pemeriksaan keamanan fase 2

Oleh Memeng, 2026-12-29, branch `task/12-fase2-dashboard` (`git diff main -- src`).

Cara periksa: baca kode; `jest __tests__/db/seed-dev.test.ts __tests__/features/dev` (16 lulus); satu test bukti sementara (lulus, lalu dihapus). **Tidak** build, adb, atau Metro. APK release belum ada.

**Wajib sekarang: tidak ada.** Tidak ada temuan kritis, tinggi, atau sedang.

## Jawaban tiga pertanyaan

**1. Data uji di APK production: tidak bisa aktif** (terbukti di kode dan test; belum diuji di APK).
- `isDevVariant()` (`src/db/seed-dev.ts:46-48`) mensyaratkan `__DEV__` **dan** folder database memuat `/id.kefintrack.app.dev/`. Build release membuat `__DEV__` false, dan APK harian beridentitas `id.kefintrack.app`. Folder tidak diketahui berarti mati.
- `insertSeedData` dan `deleteSeedData` memeriksa ulang sendiri, tidak hanya menyembunyikan tombol. Tidak ada tautan (deep link) yang menjalankannya.

**2. "Hapus data uji": transaksi asli aman** (terbukti).
- Hanya baris `created_at = -1` yang dihapus. Transaksi baru selalu diisi `Date.now()`, dan ubah transaksi tidak menyentuh `created_at` (dicoba menyelipkan `-1` lewat input ubah: diabaikan). Tidak ada perintah ubah data di `deleteSeedData`.
- Kategori "Data uji" yang sudah dibuat pengguna **sebelum** tombol tambah tidak dicatat, jadi tidak dihapus. Kategori buatan seed yang dipakai transaksi asli juga dipertahankan.
- Baris data uji yang kamu ubah tetap dianggap data uji dan ikut terhapus. Ini sudah disebut di dialog konfirmasi.

**3. Log: tidak ada data keuangan atau nama** (terbukti di `src/`). Semua `console.warn` hanya berisi kode error, termasuk yang baru (laporan periode, nama panggilan, data uji). Hasil ukur waktu hanya tampil di layar. Log native APK release belum diperiksa.

## Temuan (semua boleh ditunda)

### F2-01 (Rendah) Kategori seed yang sudah diganti nama ikut terhapus. TERBUKTI
- **Lokasi:** `src/db/seed-dev.ts:166-186` (`removeSeedCategory` hanya melihat id tercatat).
- **Dampak:** kategori "Data uji" buatan tombol, yang kamu ganti nama (misalnya "Liburan") untuk dipakai sendiri tetapi belum ada transaksi aslinya, hilang saat "Hapus data uji". Tidak ada transaksi yang hilang. Hanya varian dev.
- **Saran:** hapus hanya bila `nameKey` masih sama dengan "Data uji"; tambah test.

### F2-02 (Rendah) Kode data uji ikut terbawa di APK harian. DUGAAN
- **Lokasi:** `src/app/(tabs)/pengaturan.tsx` mengimpor `DevDataSection` secara statis.
- **Dampak:** kodenya mati tetapi ada di bundel. Tidak bisa dijalankan pengguna; hanya relevan bagi orang yang membongkar dan mengubah APK.
- **Saran:** boleh dibiarkan.

### F2-03 (Rendah) Penanda data uji dan pulihkan backup. DUGAAN (fitur belum ada)
- **Dampak:** backup dari varian dev yang dipulihkan ke aplikasi harian akan membawa baris data uji, dan aplikasi harian tidak punya tombol hapusnya.
- **Saran:** saat mengerjakan fase 6, hapus data uji sebelum backup, atau pulihkan menolak/melewati `created_at = -1`.

## Lainnya

- SQL injection: query baru (`summary.ts`, `settings.ts`) berparameter lewat Drizzle. Nama panggilan dibatasi 20 karakter dan hanya ditampilkan sebagai teks.
- `package.json` tidak berubah; `npm audit --omit=dev` tetap 11 (6 tinggi, 5 sedang), sama dengan S-06. `react-native-svg` kini dipakai layar baru, tetapi hanya impor utama, bukan `react-native-svg/css` yang rentan.
- Tidak ada perubahan izin, manifest, atau konfigurasi build. S-01 dan S-02 tetap harus dicek pada APK harian pertama.
- APK harian belum dibuat (task 11). Selama catatan asli disimpan di varian dev, ingat bahwa build debug bisa dibaca lewat USB debugging (dugaan, tidak diuji karena HP sedang dipakai).

# Pemeriksaan keamanan fase 3 (kunci aplikasi)

Oleh Memeng, 2026-12-29, branch `task/17-fase3-kunci` (`git diff main`). Bagian dari task 21.

Cara periksa: baca kode dan sumber native `expo-secure-store` dan `expo-local-authentication`; jalankan test kunci, service auth, biometrik, hapus data, dan plugin (10 suite, 120 lulus; bukan seluruh `cek.sh`); `npm audit`; pola rahasia pada `git log -p main..HEAD` (tidak ada). **Tidak** build, adb, HP, atau Metro. Perilaku jendela Android (urutan Modal, recents, dialog biometrik) belum diuji di HP.

Label: **Terbukti** = terlihat di kode, file, atau keluaran perintah. **Dugaan** = belum diuji.

## Ringkasan

Tidak ada temuan kritis atau tinggi. Tidak ditemukan jalan masuk tanpa PIN/biometrik lewat tautan atau tombol kembali.

| No | Tingkat | Temuan | Status bukti |
|---|---|---|---|
| F3-01 | Sedang | Data PIN hilang: siapa pun bisa membuat PIN baru lalu melihat semua data | Terbukti (alur); pemicunya dugaan |
| F3-02 | Sedang | Sidik jari baru atau wajah "lemah" bisa membuka dan mengganti PIN | Terbukti (kode); dampak di HP dugaan |
| F3-03 | Rendah | Dialog "Buang isian?" mungkin muncul di atas layar kunci | Dugaan |
| F3-04 | Rendah | Isi layar tidak ditutup bila ditinggal saat dialog biometrik terbuka | Dugaan |
| F3-05 | Rendah | Tahanan salah PIN tetap 30 detik, tidak naik | Terbukti |
| F3-06 | Rendah | Sembunyikan recents: belum ada di `android/` sekarang; Android 12 ke bawah tidak tercakup | Terbukti (file); tampilan dugaan |
| F3-07 | Info | "Hapus data" bisa dijalankan tanpa PIN (sesuai F-03.7) | Terbukti |

## Temuan

### F3-01 (Sedang) Pemulihan saat data PIN hilang atau rusak
- **Lokasi:** `src/features/kunci/lost-pin-screen.tsx:56`, `src/features/kunci/use-lock-gate.ts:59`, `src/services/auth.ts:282-294`.
- **Terbukti:** bila `pin_hash` tidak terbaca atau rusak dan penanda `pin_created` ada, layar menawarkan "Buat PIN baru" tanpa bukti apa pun, lalu seluruh data terbuka. `expo-secure-store` mengembalikan `null` bila kunci Keystore tidak cocok lagi (`SecureStoreModule.kt`, cabang `BadPaddingException`). Gagal baca sesaat melempar error dan tetap terkunci (benar).
- **Dugaan:** seberapa sering kunci Keystore hilang di HP Bos. Orang tanpa root tidak bisa memicunya dengan sengaja (menghapus data aplikasi ikut menghapus database).
- **Dampak:** jarang terjadi, tetapi saat terjadi kunci aplikasi tidak melindungi apa pun.
- **Opsi A (tetap):** tidak pernah mengunci pemilik dari datanya; pelindungnya hanya kunci layar HP.
- **Opsi B (disarankan):** sebelum "Buat PIN baru" di keadaan `lost`, wajib lolos `authenticateAsync` dengan `disableDeviceFallback: false` (biometrik **atau** PIN/pola HP). Bila `getEnrolledLevelAsync()` menyatakan HP tanpa kunci layar, pakai alur sekarang agar data tidak terkunci selamanya. Batal atau gagal: tetap terkunci. Tambah test.
- **Batas opsi B:** orang yang tahu PIN HP tetap bisa lolos. Perlu keputusan Bos.

### F3-02 (Sedang) Biometrik lebih longgar daripada PIN
- **Lokasi:** `src/services/auth.ts:398-402` dan `477-489`, `src/features/kunci/use-pin-reset.ts`.
- **Terbukti:** `biometricsSecurityLevel` tidak diisi, jadi bawaannya `weak` (termasuk wajah kamera biasa, Android Class 2). Aplikasi menerima biometrik mana pun yang terdaftar di HP, termasuk yang baru ditambahkan, dan F-03.6 mengizinkan ganti PIN dengannya.
- **Dampak:** orang yang tahu PIN HP bisa mendaftarkan jarinya, membuka Kefintrack, lalu mengganti PIN. Wajah kelas lemah berisiko ditipu (dugaan, bergantung HP).
- **Saran:** (1) untuk reset PIN (idealnya juga buka kunci) pakai `biometricsSecurityLevel: 'strong'`, dan periksa kemampuan HP dengan tingkat yang sama; kunci wajah di Infinix mungkin jadi tidak tersedia. (2) Mendeteksi sidik jari baru butuh nilai SecureStore ber-`requireAuthentication` yang batal saat pendaftaran berubah; lebih rumit. Perlu keputusan Bos: perbaiki atau terima risikonya.

### F3-03 (Rendah) Dialog di atas layar kunci
- **Lokasi:** `src/features/transaksi/use-form-navigation.ts:56`, `src/features/transaksi/transaction-form.tsx:97`.
- **Dugaan:** saat terkunci dengan form berisi perubahan, tautan `kefintrack://` yang menutup form memicu dialog "Buang isian?". Modal yang dibuka belakangan berada di atas Modal kunci.
- **Dampak:** isian belum tersimpan bisa dibuang tanpa PIN. Data keuangan tidak tampil. Dialog lain hanya muncul karena ketukan, jadi tidak terkena.
- **Saran:** gerbang membagikan status terkunci; `isVisible` dialog dimatikan selama terkunci. Cek di HP (lihat checklist).

### F3-04 (Rendah) Dialog biometrik dari Pengaturan
- **Lokasi:** `src/features/kunci/use-away-lock.ts:33`.
- **Terbukti:** bila dialog biometrik terbuka saat aplikasi pindah ke belakang, penutup tidak dipasang.
- **Dugaan:** menekan Home saat mengaktifkan saklar membuat layar Pengaturan terlihat sekejap saat kembali (juga di recents Android 12 ke bawah). Kunci 1 menit tetap bekerja.
- **Saran:** pasang penutup bila aplikasi masih di belakang setelah dialog selesai.

### F3-05 (Rendah) Tahanan tidak naik
- **Lokasi:** `src/services/auth.ts:165-177`.
- **Terbukti:** setelah 30 detik hitungan kembali nol, jadi sekitar 10 tebakan per menit tanpa batas. Hitungan bertahan setelah aplikasi ditutup dan jam HP tidak berpengaruh (benar).
- **Dampak:** PIN acak butuh berminggu-minggu; PIN mudah (tanggal lahir, 123456) cepat tertebak oleh orang yang memegang HP.
- **Saran:** tahanan bertingkat (30 detik, 5 menit, 30 menit). Mengubah PRD F-03.4, perlu persetujuan Bos.

### F3-06 (Rendah) Recents
- **Lokasi:** `plugins/with-hidden-recents-preview.js`, `android/app/src/main/java/id/kefintrack/app/dev/MainActivity.kt`.
- **Terbukti:** `MainActivity.kt` saat ini tidak memanggil `setRecentsScreenshotEnabled(false)`; folder `android/` belum di-prebuild ulang. `tools/build-apk.js` memakai `prebuild --clean`, jadi APK release akan memuatnya, tetapi pemeriksa APK tidak memeriksanya.
- **Terbukti:** hanya Android 13+. Screenshot dan rekam layar sengaja tetap bisa.
- **Saran:** prebuild ulang dan build varian dev sebelum uji HP. `FLAG_SECURE` hanya bila Bos mau screenshot ikut dilarang.

### F3-07 (Info) Hapus data tanpa PIN
- **Lokasi:** `src/features/kunci/forgot-pin-screen.tsx:54`, `src/services/auth.ts:538-545`.
- **Dampak:** pemegang HP bisa menghapus semua catatan lewat dua konfirmasi, juga saat tahanan. Tidak membocorkan data. Sampai fase 6 tidak ada cadangan. Sesuai PRD; dicatat sebagai risiko yang diterima.

## Penyimpanan PIN

Terbukti: hanya `salt:SHA-256(salt+PIN)` (salt acak 16 byte) di SecureStore, yang dienkripsi dengan kunci Android Keystore; PIN tidak ditulis ke database atau log. Cadangan awan dan pindah HP dikecualikan (`allowBackup=false` dan `dataExtractionRules`). Hash satu putaran dapat diterima: tanpa root, nilai ini tidak bisa diambil. Database **tidak** dienkripsi; kunci aplikasi hanya melindungi layar.

## Checklist F-03

"Test" = dijaga test yang lulus; "HP" = masih harus dicoba di HP.

| Kriteria | Hasil pemeriksaan | Sisa |
|---|---|---|
| F-03.1 Buat PIN 2 kali sebelum masuk | Lulus (test) | HP |
| F-03.2 Terkunci setelah 1 menit atau tutup penuh, tanpa data | Lulus (test) | HP; F3-03, F3-04, F3-06 |
| F-03.3 Biometrik atau PIN | Lulus (test), tanpa cadangan PIN HP | HP; F3-02 |
| F-03.4 Salah 5 kali ditahan 30 detik | Lulus (test); biometrik tidak memintas tahanan | HP; F3-05 |
| F-03.5 Alasan bila biometrik tidak bisa | Lulus (test) | HP |
| F-03.6 Lupa PIN lewat biometrik, data tetap | Lulus (test) | HP; F3-02 |
| F-03.7 Hapus data 2 konfirmasi | Lulus (test); PIN dihapus paling akhir. Folder foto belum ada | HP |
| F-03.8 Ganti PIN butuh PIN lama | Lulus (test), juga lewat `kefintrack://ganti-pin` menurut kode | HP |

### Uji di HP (setelah prebuild dan build ulang)
- [ ] Tutup penuh, buka: hanya layar kunci.
- [ ] Tinggal kurang dari 1 menit: terbuka; 1 menit atau lebih: terkunci, tanpa kedipan data.
- [ ] Tombol kembali di layar kunci tidak membuka aplikasi.
- [ ] Saat terkunci buka `kefintrack-dev://transaksi/1`, `://kategori`, `://ganti-pin`: tetap layar kunci.
- [ ] Form berisi perubahan, kunci, buka `kefintrack-dev://`: tidak ada dialog di atas kunci (F3-03).
- [ ] Sheet tambah, dialog hapus, dan pemilih tanggal terbuka, tinggal 1 menit: kunci menutupi semuanya.
- [ ] Buka `kefintrack-dev://transaksi-form` saat terkunci: keyboard tidak mengisi form di belakang.
- [ ] Recents: isi tidak terlihat.
- [ ] Mulai ulang saat ditahan: tahanan tetap ada.

## Lainnya (terbukti)
- **Tautan (S-04):** ditangani. Seluruh navigator ada di dalam gerbang (`src/app/_layout.tsx`), dijaga test.
- **Log:** hanya kode error.
- **Izin:** pustaka biometrik menambah `USE_BIOMETRIC` dan `USE_FINGERPRINT` (izin biasa). Belum terlihat di manifest gabungan yang ada karena belum dibangun ulang. S-01 tetap berlaku untuk production.
- **Dependensi:** `npm audit --omit=dev` tetap 11 (6 tinggi, 5 sedang), sama dengan S-06.

## Tindak lanjut (Mbot, 2026-12-30)

- F3-01, F3-02, F3-03, dan F3-04 sudah diperbaiki di kode; belum diuji di HP. F3-05 tetap (keputusan Bos).
- Sisa risiko F3-01: di Android 9/10 (API 28-29) verifikasi pemilik saat data PIN hilang juga menerima biometrik kelas lemah, karena AndroidX tidak mendukung kelas kuat bersama kunci layar. HP Bos (Android 16) tidak terkena.

# Pemeriksaan keamanan fase 4 (scan nota)

Oleh Memeng, 2026-12-30, branch `task/22-fase4-scan-nota` (`git diff main`, task 22-26). Bagian keamanan task 27.

Cara periksa: baca kode, sumber dependensi, manifest utama dan gabungan **debug** di `android/`, pola rahasia pada `git log --all -p`, `npm audit`, dan 12 suite jest terkait (264 lulus; bukan seluruh `cek.sh`). **Tidak** memanggil Gemini, build, adb, HP, atau Metro. APK release belum ada.

Label: **Terbukti** = terlihat di kode, file, atau keluaran perintah. **Dugaan** = belum diuji.

## Ringkasan

Tidak ada temuan kritis, tinggi, atau sedang. **Tidak ada perbaikan kode yang wajib sebelum fase 4 di-merge.** Yang wajib: uji di HP (daftar di bawah) dan pemeriksaan APK sebelum APK harian dipakai.

| No | Tingkat | Temuan | Status bukti | Kapan |
|---|---|---|---|---|
| F4-01 | Rendah | Foto nota permanen bisa menjadi file yatim | Terbukti (kode); kejadiannya dugaan | Boleh ditunda |
| F4-02 | Rendah | Teks dari nota bisa memuat karakter kendali atau awalan rumus | Terbukti (kode) | Wajib di task export (fase 7) |
| F4-03 | Rendah | API key asli di varian dev dan di papan klip | Dugaan | Kebiasaan pakai, tanpa kode |
| F4-04 | Rendah | Kamera bisa tetap menyala di balik layar lain | Dugaan | Boleh ditunda, cek di HP |
| F4-05 | Info | Foto langsung terkirim begitu tombol potret ditekan | Terbukti | Diterima (PRD) |

## Temuan

### F4-01 (Rendah) Foto permanen yatim
- **Lokasi:** `src/services/transactions.ts` (`createTransactionWithPhoto`, `deleteTransaction`), `src/services/photos.ts` (`deletePhoto`).
- **Terbukti:** foto disalin sebelum baris disimpan, dan gagal hapus foto hanya dicatat sebagai `UNKNOWN`. Tidak ada penyapu untuk `files/receipts`.
- **Dugaan:** aplikasi ditutup paksa di antara keduanya, atau penghapusan file gagal (jarang).
- **Dampak:** foto nota tertinggal di folder privat aplikasi walau transaksinya tidak ada. Tidak terbaca aplikasi lain dan tidak ikut cadangan. "Hapus data" tetap membuangnya.
- **Saran:** saat aplikasi dimulai, hapus file di `receipts` yang tidak dirujuk `photo_file` mana pun. Perhatikan juga saat pulihkan backup (fase 6).

### F4-02 (Rendah) Teks nota sebagai data tak dipercaya
- **Lokasi:** `src/lib/validate-receipt.ts` (`toLine`).
- **Terbukti:** toko dan keterangan hanya dirapikan spasinya dan dipotong. Karakter kendali non-spasi, pembalik arah teks (U+202E), dan awalan `=`, `+`, `-`, `@` lolos.
- **Dampak sekarang:** hanya tampilan yang bisa membingungkan; ditampilkan sebagai teks, disimpan lewat query berparameter. **Dampak nanti:** teks berawalan `=` di file CSV/Excel bisa dijalankan sebagai rumus.
- **Saran:** task export menulis semua teks (hasil scan **dan** ketikan) sebagai sel teks, bukan rumus, dengan test.

### F4-03 (Rendah) API key di luar SecureStore
- **Dugaan:** varian dev adalah build debug; lalu lintas jaringannya (termasuk header `x-goog-api-key`) bisa dilihat lewat alat dev bila HP tersambung ke komputer. Key yang ditempel juga bisa tertinggal di riwayat papan klip keyboard.
- **Saran untuk Bos:** pakai key dari project Google tanpa penagihan (billing) agar kebocoran tidak menimbulkan biaya; hapus riwayat papan klip sesudah menempel; matikan debugging USB bila tidak dipakai. Bila key dicurigai bocor, cabut di AI Studio dan buat baru.

### F4-04 (Rendah) Kamera di balik layar lain
- **Lokasi:** `src/features/scan/camera-stage.tsx` (kamera dilepas hanya saat `isCovered`, bukan saat layar kehilangan fokus).
- **Dugaan:** tautan `kefintrack://transaksi-form` saat kamera terbuka menumpuk form di atasnya, sehingga kamera tetap hidup di belakang. Tidak ada foto yang diambil atau dikirim tanpa ketukan.
- **Saran:** lepas kamera bila layar tidak fokus (`useIsFocused`).

### F4-05 (Info) Data yang dikirim ke Gemini
- **Terbukti:** yang dikirim hanya foto (JPEG, sisi terpanjang 1280, 70%), instruksi tetap, dan skema jawaban. Tidak ada transaksi, nama panggilan, atau data pengguna lain. "Tes API key" hanya mengirim "Halo".
- **Terbukti:** tidak ada layar konfirmasi antara potret dan kirim. PRD (Privasi) mencatat paket gratis bisa memakai kiriman untuk pengembangan Google dan Bos sudah menerima.
- **Dugaan:** metadata EXIF tidak terbawa karena foto ditulis ulang; belum diperiksa pada file asli.
- **Saran pakai:** potret notanya saja; hindari nomor kartu, KTP, atau dokumen lain di dalam bingkai.

## Yang sudah aman (terbukti di kode)

- **API key:** hanya di SecureStore (`gemini_api_key`), dikirim lewat header HTTPS, tidak di URL atau log; error asli dibuang. Tidak ada di `src/`, env, atau riwayat git (pola `AIza`, `AQ.`, `AT.`, private key: kosong). Isian tersembunyi, tertutup lagi saat pindah layar atau terkunci. "Hapus data" menghapusnya.
- **Jawaban Gemini:** harus `isReceipt === true`; total bilangan bulat 1 sampai 999.999.999.999; tanggal tidak boleh sebelum 2000 atau di masa depan; jawaban rusak menjadi isian kosong. Tidak ada yang tersimpan tanpa "Simpan". Instruksi menolak perintah dari foto; kalaupun tertipu, akibatnya hanya isian salah yang masih Bos periksa.
- **Kuota:** tidak ada pengulangan otomatis; ketuk ganda diabaikan; batas 30 detik.
- **Foto sementara:** foto asli dihapus setelah dikecilkan (juga saat gagal); hasil kecil dihapus saat batal, foto ulang, tutup, atau simpan; sisa di cache disapu saat aplikasi dimulai. Setelah "Hapus data", isi aplikasi dilepas sehingga foto form ikut dibuang.
- **Foto permanen:** `files/receipts` (privat), nama diperiksa polanya (tidak bisa keluar folder), ikut terhapus bersama transaksi. "Hapus data" menghapus folder sebelum PIN, jadi bila gagal data tetap terkunci.
- **Cadangan:** `allowBackup=false` dan `dataExtractionRules` mengecualikan `file`, jadi foto tidak ikut cadangan awan atau pindah HP.
- **Tautan dan kunci:** `/kamera` berada di dalam gerbang kunci; saat terkunci kamera dilepas, izin tidak diminta, scan berjalan dibatalkan. Foto layar penuh dan dialog (termasuk peringatan ganda) disembunyikan selama terkunci.

## Izin dan dependensi

- **Terbukti (manifest `android/`, debug):** `CAMERA` ditambah; `RECORD_AUDIO` tidak ada; `tools/apk-checks.js` menolak APK yang memintanya.
- **Terbukti:** manifest gabungan debug masih memuat ML Kit barcode dan `datatransport`. `expo-dev-launcher` memasangnya `debugOnly`, dan `expo-camera` hanya `compileOnly` karena `expo.camera.barcode-scanner-enabled=false`.
- **Dugaan:** APK release tidak memuatnya (kecuali satu `meta-data` `barcode_ui` yang tidak berbahaya). **Cek di APK harian:** `aapt dump xmltree <apk> AndroidManifest.xml` tidak memuat `datatransport` atau `BarcodeRegistrar`; izin sesuai S-01.
- **Terbukti:** `npm audit --omit=dev` tetap 11 (6 tinggi, 5 sedang), paket yang sama dengan S-06. Paket baru (`expo-camera`, `expo-image-manipulator`, `expo-file-system`) tidak muncul di daftar.

## Kuota gratis Gemini

**Belum bisa dipastikan.** Dokumen proyek hanya menyebut model `gemini-3.5-flash-lite` paket gratis dan bahwa batasnya bisa berubah; tidak ada angka. Angka tidak dikarang di sini. Syarat task 27 "kuota gratis dicatat" masih terbuka: Bos melihat halaman batas pemakaian (rate limit) untuk key-nya di Google AI Studio, lalu angkanya dicatat beserta tanggalnya. Satu scan atau satu "Coba lagi" atau satu "Tes API key" = satu permintaan.

## Uji di HP (bangun ulang varian Dev dulu)

- [ ] Saat kamera, "Membaca nota...", form hasil scan, foto layar penuh, dan peringatan ganda terbuka: tinggal 1 menit, kunci menutupi semuanya, recents tidak memperlihatkan isi.
- [ ] Saat terkunci buka `kefintrack-dev://kamera`: tetap layar kunci, indikator kamera tidak menyala.
- [ ] Saat kamera terbuka buka `kefintrack-dev://transaksi-form`: lihat apakah indikator kamera tetap menyala (F4-04).
- [ ] Batal, foto ulang, simpan, dan tutup paksa lalu buka: folder cache `Camera` dan `ImageManipulator` kosong.
- [ ] Hapus transaksi berfoto dan "Hapus data": folder `files/receipts` kosong.

