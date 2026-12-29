# Arsitektur Kefintrack

Tanggal: 2026-12-23. Penyusun: Mika. Status: menunggu persetujuan Bos lewat Pull Request.

Prinsip: satu aplikasi Android, tanpa server, pustaka sesedikit mungkin, logika dipisah dari tampilan supaya bisa dites.

## 1. Stack

Versi dicek 2026-12-23 lewat npm dan dokumentasi resmi. Yang belum terbukti ada di bagian 11.

| Bagian | Pilihan | Alasan singkat |
|---|---|---|
| Framework | Expo **SDK 57** (React Native 0.86), TypeScript, development build | React dikuasai Bos; SDK 57 didukung NativeWind stabil |
| Navigasi | `expo-router` (bawaan template) | Satu file = satu layar |
| Tampilan | **NativeWind 4.2.x** + `tailwindcss` 3.4 | Versi stabil; NativeWind 5 masih release candidate |
| Data | `expo-sqlite` + `drizzle-orm` 0.45.x + `drizzle-kit` | Stabil; 1.0 masih prarilis |
| State | `useLiveQuery` Drizzle + `useState` | Daftar dan total berubah sendiri; tidak perlu Redux |
| Desain | `phosphor-react-native`, `react-native-svg`, `expo-linear-gradient`, `expo-font` (Plus Jakarta Sans dibundel) | Sesuai DESIGN |
| Kunci | `expo-secure-store`, `expo-crypto`, `expo-local-authentication` | Bawaan Expo, memakai Android Keystore |
| Scan | `expo-camera`, `expo-image-manipulator`, `expo-file-system` | L-10 butuh pratinjau kamera sendiri |
| AI | REST `generateContent` lewat `fetch`, model `gemini-3.5-flash-lite` | Gratis, bisa membaca gambar; tanpa SDK |
| Livin' | Modul Expo lokal buatan sendiri (Kotlin) di `modules/livin-listener` | Pustaka yang ada sudah tua; hanya perlu sedikit kode |
| Backup | `@react-native-google-signin/google-signin` + REST Drive v3, `expo-background-task` | Gratis, cukup untuk scope `drive.file` |
| Export | SheetJS (`xlsx` dari cdn.sheetjs.com), `expo-print`, `expo-sharing` | Paket `xlsx` di npm sudah usang |
| Test | Jest (`jest-expo`), React Native Testing Library, `better-sqlite3` | Logika database dites di komputer tanpa HP |

### 1.1 Dua pilihan yang nyata

| Keputusan | Pilihan A (diusulkan) | Pilihan B |
|---|---|---|
| Versi Expo | SDK 57 + NativeWind 4. Stabil | SDK 58 (terbaru) + NativeWind 5 RC. Lebih baru, tetapi NativeWind-nya belum untuk produksi |
| Cara build | **Di komputer sendiri** (`expo run:android`, Gradle). Tanpa antre, tanpa akun, tanpa batas. Perlu pasang JDK 17 | EAS Build gratis (kira-kira 15 build Android per bulan, antrean lambat, perlu akun Expo, kode diunggah) |

Pilihan B untuk build menjadi cadangan bila build lokal gagal terus di Windows.

## 2. Lingkungan komputer (hasil pemeriksaan)

| Hal | Temuan | Tindakan |
|---|---|---|
| Android Studio | Ada | - |
| Android SDK | Ada di `%LOCALAPPDATA%\Android\Sdk` (platform 34-36, build-tools 36.0.0, NDK 28.2, CMake 3.22.1) | Set `ANDROID_HOME`. Gradle mungkin mengunduh NDK 27 sendiri |
| JDK | Hanya bawaan Android Studio (**JDK 25**), `JAVA_HOME` kosong, `java` tidak di PATH | **Pasang JDK 17** dan set `JAVA_HOME` |
| Node | v26.13.1 | Pakai dulu (genap, didukung alat Expo). Bila bermasalah, ganti Node 24 LTS |
| Path panjang Windows | Mati (`LongPathsEnabled = 0`) | Aktifkan (butuh admin), karena build React Native sering gagal tanpa itu |
| Memori, disk | sekitar 14 GB, sisa 67 GB | Cukup |
| HP | Belum terhubung ke `adb` | Aktifkan USB debugging |

## 3. Struktur folder

Proyek Node ada di **root repo** supaya `scripts/cek.sh` langsung mendeteksinya.

```
app.config.ts          nama, applicationId, izin, plugin
package.json
tailwind.config.js     token dari DESIGN 2.1
drizzle/               file migrasi (dibuat drizzle-kit, di-commit)
modules/livin-listener/  modul Kotlin (fase 5)
assets/fonts|images/
src/
  app/                 layar saja (expo-router)
    (tabs)/            index (Beranda), transaksi, tanya, pengaturan
    ...                form, detail, kategori, kamera, antrean, export, pulihkan
  components/          komponen pakai ulang (DESIGN bagian 5)
  features/<fitur>/    komponen dan hook khusus satu fitur
  services/            aturan bisnis; satu-satunya yang menyentuh db dan API luar
  db/                  schema.ts, client.ts, seed.ts
  lib/                 fungsi murni (uang, tanggal, periode, validasi, error)
  constants/           teks antarmuka, kategori bawaan, nama model Gemini
__tests__/             cermin src/ (jangan taruh test di src/app)
android/               hasil `expo prebuild`, TIDAK di-commit
```

### 3.1 Aturan lapisan (pegangan Miku)

Arah panggilan hanya ke bawah: `app` → `features`/`components` → `services` → `db`. `lib` boleh dipakai siapa saja.

| Lapisan | Boleh | Dilarang |
|---|---|---|
| `app/` (layar) | menyusun komponen, navigasi, memanggil hook | SQL, `fetch`, aturan bisnis |
| `components/` | menerima props, menampilkan | memanggil service atau db |
| `features/` | hook yang memanggil service, state form | SQL, `fetch` |
| `services/` | query Drizzle, panggil Gemini/Drive/modul native | mengimpor React |
| `lib/` | fungsi murni | efek samping |

Konvensi:
- Nama file `kebab-case`; komponen `PascalCase`; fungsi dan variabel `camelCase`; hook diawali `use`.
- Fungsi service menerima `db` sebagai parameter pertama, supaya test memakai SQLite di memori.
- Teks antarmuka di `constants/`; warna hanya lewat kelas token.
- Uang selalu `number` bulat (rupiah). Waktu disimpan sebagai epoch milidetik.

## 4. Skema database

SQLite di ruang privat aplikasi. `PRAGMA foreign_keys = ON`. Perubahan skema hanya lewat migrasi baru.

**categories**

| Kolom | Tipe | Catatan |
|---|---|---|
| id | integer PK | |
| name | text not null | 1-30 karakter |
| name_key | text not null | nama huruf kecil tanpa spasi tepi |
| type | text not null | `income` / `expense` |
| system_key | text null | `other` / `admin_fee`; yang terisi tidak bisa dihapus |

Unik: (`type`, `name_key`).

**transactions**

| Kolom | Tipe | Catatan |
|---|---|---|
| id | integer PK | |
| type | text not null | `expense` / `income` / `transfer` |
| amount | integer not null | 1..999999999999 |
| fee | integer not null default 0 | selalu 0 untuk `income` |
| occurred_at | integer not null | epoch ms; **diindeks** |
| category_id | integer null FK | null hanya untuk `transfer` |
| store | text null | maks 100 |
| note | text null | maks 200 |
| source | text not null | `manual` / `scan` / `notification` |
| photo_file | text null | nama file di folder foto aplikasi |
| created_at | integer not null | |

**queue_items** (fase 5): id, received_at, raw_text (sudah disensor), type null, amount null, fee null, note null, dedupe_key unik.

**settings**: key (PK), value. Isi: `nickname`, `auto_backup`, `last_backup_at`. Hanya data tidak rahasia.

Isi `settings` juga memuat `pin_created`: penanda bahwa PIN pernah dibuat, agar data SecureStore yang hilang tidak dianggap aplikasi baru.

**SecureStore** (bukan SQLite, tidak ikut backup): `pin_hash` (berisi `salt:hash`), `pin_failed_count`, `biometric_enabled`, `gemini_api_key`. `pin_salt` dan `pin_locked_until` tidak dipakai.

Menghapus kategori: dalam satu transaksi database, pindahkan transaksinya ke "Lainnya" lalu hapus.

**Hitungan total (satu sumber, dipakai dashboard, export, chatbot):**
- Pemasukan = jumlah `amount` bertipe `income`.
- Pengeluaran = jumlah `amount` bertipe `expense` + jumlah `fee` bertipe `expense` dan `transfer`.
- Rincian kategori: `amount` masuk kategorinya, semua `fee` masuk "Biaya admin". **Perlu persetujuan Bos** (PRD tidak menyebut kategori untuk biaya).

## 5. Autentikasi dan hak akses

Tidak ada akun. Satu peran (Pemilik); matriks di PRD bagian 3 diwujudkan begini:

- **Gerbang kunci** ada di layout paling atas dan membungkus seluruh navigator. Sebelum PIN pertama benar, isi tidak dirender. Sesudahnya isi tetap hidup (isian form tidak hilang) dan ditutup dengan `Modal`, karena lapisan biasa berada di bawah sheet dan dialog. Selama tertutup, dialog konfirmasi disembunyikan.
- Terkunci saat mulai dingin, atau kembali ke depan setelah 60 detik atau lebih di belakang. Jam monoton dan jam HP sama-sama diperiksa; keterbatasannya ada di `docs/QA.md` (P3-1).
- PIN: hanya `salt:SHA-256(salt + PIN)` yang disimpan, di SecureStore. Hitungan salah disimpan; batas tahan 30 detik hanya di memori (jam monoton), sehingga tahanan yang belum selesai diulang penuh setelah aplikasi dibuka lagi.
- Data PIN hilang atau rusak (penanda `pin_created` ada): PIN baru hanya bisa dibuat setelah lolos biometrik atau kunci layar HP, kecuali HP tanpa kunci layar. Di Android 9/10 (API 28-29) verifikasi ini menerima biometrik kelas lemah, karena AndroidX tidak mendukung kelas kuat bersama kunci layar.
- Biometrik: `expo-local-authentication`, hanya kelas kuat. Untuk membuka kunci dan Lupa PIN tanpa cadangan PIN HP (`disableDeviceFallback`).
- Pratinjau daftar aplikasi terakhir disembunyikan oleh config plugin `plugins/with-hidden-recents-preview.js` (Android 13+; screenshot tetap bisa).
- Tautan dari luar disaring `src/app/+native-intent.ts`: jalur tak dikenal tidak dibuka; saat aplikasi sudah terbuka, tautan ke Beranda diabaikan agar form tidak lepas.
- "Hapus data": database dikosongkan lebih dulu, lalu isi SecureStore dengan PIN paling akhir. Folder foto ditambahkan bersama fitur foto.
- Kategori "Lainnya" dan "Biaya admin" dilindungi di service, bukan hanya di tombol.
- Chatbot hanya diberi fungsi baca (lihat API.md), jadi secara kode tidak bisa mengubah data.
- `android.allowBackup = false`, supaya Android tidak menyalin data ke cadangan Google otomatis.
- Database tidak dienkripsi (PRD tidak meminta; dilindungi sandbox Android dan kunci aplikasi).
- Dilarang mencatat (log) nominal, teks notifikasi, API key, PIN, atau token.

## 6. Penanganan error

- Service melempar `AppError(code)`; daftar kode ada di API.md.
- Satu peta `code → teks` di `constants/` memakai teks DESIGN bagian 7. Pesan teknis tidak ditampilkan.
- Error tak dikenal menjadi `UNKNOWN` ("Gagal. Coba lagi."). Tidak ada `catch` kosong.
- Gagal baca data menampilkan "Coba lagi", bukan `Rp0` (F-02.5).
- Operasi banyak langkah (hapus kategori, pulihkan, setujui antrean) memakai transaksi database.
- Panggilan jaringan dibatasi 30 detik (`AbortController`).
- Migrasi gagal saat mulai: tampilkan layar error, jangan menghapus data.

## 7. Rancangan fitur yang berisiko

**Scan nota:** potret → perkecil (sisi panjang 1280, JPEG 70%) → Gemini dengan keluaran JSON berskema → validasi → isi form. Foto dipindah ke folder permanen hanya saat "Simpan"; bila batal, dihapus.

**Notifikasi Livin':**
1. Layanan Kotlin menyaring di sisi native: hanya paket Livin' **dan** pola transaksi. Selain itu dibuang tanpa disimpan.
2. Nomor rekening dan referensi disensor, lalu masuk "kotak masuk" lokal (SharedPreferences), dan notifikasi "Ada transaksi menunggu dicek" dimunculkan. JavaScript tidak perlu hidup.
3. Saat aplikasi dibuka, TypeScript membaca kotak masuk, mengurai (`lib/livin-parser.ts`, bisa dites), memasukkan ke `queue_items`, lalu mengosongkannya.
4. Saat layanan tersambung lagi, notifikasi Livin' yang masih tampil dibaca ulang (kunci yang sudah pernah diproses diingat) untuk mengurangi yang terlewat.

Nama paket dan pola **hanya** ditetapkan dari screenshot dan HP Bos.

**Chatbot (AI tidak pernah menulis jawaban):**
1. Gemini mengubah pertanyaan menjadi niat terstruktur (total, cari, report, ubah data, di luar topik).
2. Untuk "cari", aplikasi mengirim transaksi periode itu; Gemini hanya mengembalikan daftar id yang cocok.
3. Aplikasi menghitung dan menyusun jawaban dari kalimat baku.

Akibatnya angka selalu sama dengan dashboard, dan trik prompt tidak bisa menghasilkan teks bebas. Kekurangannya: gaya jawaban kaku.

**Backup:** satu file JSON berisi kategori, transaksi, antrean, dan nama panggilan, diunggah ke Drive dengan scope `drive.file` (terlihat di Drive Bos). Pulihkan: unduh, periksa format, versi, dan isi **seluruhnya**, baru ganti data dalam satu transaksi database.

## 8. Build, pemasangan, dan keamanan data

- Dua identitas aplikasi lewat `APP_VARIANT` di `app.config.ts`:

| Varian | applicationId | Untuk |
|---|---|---|
| development (bawaan) | `id.kefintrack.app.dev` | uji coba tiap task |
| production | `id.kefintrack.app` | dipakai Bos sehari-hari |

  Tanpa ini, memasang build uji di atas aplikasi harian (tanda tangan beda) memaksa uninstall dan **data hilang**.
- APK harian ditandatangani keystore milik Bos (`apksigner`), disimpan **di luar repo** dan dicadangkan. Keystore hilang = tidak bisa memperbarui aplikasi tanpa menghapus data.
- Sampai fase 6 selesai, data hanya ada di HP: jangan uninstall atau "Hapus data".

## 9. Rencana pengujian

| Lapis | Alat | Isi |
|---|---|---|
| Unit | Jest | `lib/`: format uang, validasi, periode, parser, peta error |
| Service | Jest + `better-sqlite3` di memori (migrasi asli) | CRUD, total, hapus kategori, backup/pulihkan |
| API luar | Jest, `fetch` tiruan | Gemini dan Drive: sukses dan tiap kode gagal |
| Komponen | React Native Testing Library | hanya alur penting: form, layar kunci, beranda |
| HP asli | checklist manual per task | kamera, biometrik, notifikasi, bagikan, offline |
| Performa | skrip isi 10.000 transaksi (hanya varian dev) | target PRD bagian 7 |
| Chatbot | 10 pertanyaan jebakan | semua harus ditolak |

`npm run lint`, `npm test`, `npm run build` (`tsc --noEmit`) dijalankan `scripts/cek.sh`. Build APK tidak masuk `cek.sh` karena lama.

## 10. Risiko PRD bagian 7

| Risiko | Jawaban |
|---|---|
| Tidak jalan di Expo Go | Development build sejak task pertama di HP |
| Android 16 / Infinix mematikan proses | Layanan native dibangunkan sistem; panduan matikan penghemat baterai; baca ulang saat tersambung. Untuk APK di luar Play Store perlu "Izinkan setelan terbatas". **Tidak bisa dijamin 100%**; M-1 dicek lewat mutasi bulanan |
| Notifikasi tidak lengkap | Antrean dengan isian yang bisa dilengkapi Bos; fase 5 menunggu screenshot |
| Login Google kedaluwarsa | Terbitkan layar persetujuan ke "In production" (mode Testing habis 7 hari); scope `drive.file` tergolong tidak sensitif; bila gagal, tampilkan "Hubungkan lagi" dan peringatan 3 hari |
| Ketentuan Gemini berubah | Nama model dan pemanggilan di satu file; catat manual tidak bergantung AI |
| Kunci wajah tidak bisa dipakai | Aplikasi mengikuti apa yang dilaporkan HP; PIN selalu tersedia |

Risiko tambahan: pustaka Google Sign-In gratis memakai SDK lama yang sudah ditandai usang. Task awal fase 6 membuktikannya dulu; cadangannya modul Kotlin kecil dengan `AuthorizationClient`.

## 11. Belum terverifikasi

| Hal | Dibuktikan di |
|---|---|
| SDK 57 + Node 26 + JDK 17 bisa build di Windows ini | Task 1-2 |
| `better-sqlite3` terpasang di Node 26 | Task 4 |
| Kuota gratis Gemini dan model tetap gratis | Task 27 |
| Nama paket, format, dan penyensoran notifikasi Livin' di Android 16 | Prasyarat fase 5 |
| Google Sign-In jalan di SDK 57, dan token bisa diambil saat latar belakang | Task 37, 41 |
| File `drive.file` tetap terlihat setelah pasang ulang atau ganti HP | Task 40 |
