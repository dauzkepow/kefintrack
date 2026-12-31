# Daftar Task

Disusun Mika. Satu task = satu branch = satu PR.

Legenda: `[ ]` belum, `[x]` selesai (resmi saat PR di-merge).

Format:
```
- [ ] <nomor>. [area] <judul> (ID kriteria) — cek: <cara mengecek dalam 5-10 menit>
  - File / Langkah / Selesai bila
  - Belajar: <konsep> | latihan 5-10 menit
```

Aturan untuk semua task:
- Cek dasar: `bash scripts/cek.sh` hijau. Task layar dicek di HP lewat `npm run android`.
- Kode baru wajib punya test.
- Latihan dikerjakan Bos sendiri dan **tidak** ikut di-commit.
- Nomor task berlanjut antar fase.

## Persiapan Bos (sekali, sebelum task 0)
- [ ] Pasang **JDK 17** (Microsoft OpenJDK atau Temurin), set `JAVA_HOME`.
- [ ] Set `ANDROID_HOME` = `%LOCALAPPDATA%\Android\Sdk`, tambahkan `%JAVA_HOME%\bin` ke PATH.
- [ ] Aktifkan path panjang Windows (PowerShell admin): `Set-ItemProperty HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem LongPathsEnabled 1`, lalu restart.
- [ ] HP: aktifkan Opsi pengembang dan USB debugging; `adb devices` menampilkan HP.

## Fase 1: Catat manual (F-01)

- [x] 0. [mobile] Kerangka proyek Expo + linter dan formatter (dasar semua F) — cek: `bash scripts/cek.sh` menjalankan `npm run lint`, `npm test`, `npm run build`, semuanya hijau
  - File: root (`package.json`, `package-lock.json`, `app.config.ts`, `tsconfig.json`, `eslint.config.js`, `.prettierrc`, `.prettierignore`, `src/`, `__tests__/`, `.gitignore`), `docs/CODING-STANDARD.md` sebagai acuan
  - Langkah:
    1. `npx create-expo-app@latest --template default@sdk-57` (pindahkan isinya ke root tanpa menimpa file repo); buang contoh bawaan; `/android/` dan `.expo/` masuk `.gitignore`; pastikan `strict: true` dan alias `@/*` → `src/*` di `tsconfig.json`
    2. Test: `npx expo install jest-expo jest @types/jest @testing-library/react-native -- --save-dev`; minimal satu test nyata
    3. Lint dan format: `npx expo install eslint eslint-config-expo prettier eslint-config-prettier -- --save-dev`; `eslint.config.js` (flat config) memakai `eslint-config-expo/flat`, lalu aturan proyek, lalu `eslint-config-prettier/flat` paling akhir
    4. Script: `"lint": "eslint . --max-warnings 0 && prettier --check ."`, `"format": "prettier --write ."`, `"test": "jest"`, `"build": "tsc --noEmit"`
    5. `.prettierrc`: `singleQuote: true`, `semi: false`, `printWidth: 100`, `endOfLine: "auto"` (Git di Windows memakai CRLF)
    6. `.prettierignore` (dan ignore ESLint untuk folder hasil): `docs/`, `*.md`, `scripts/`, `.claude/`, `.githooks/`, `.github/`, `referensi_modern_uiux/`, `drizzle/`, `android/`, `.expo/`, `dist/`
  - Aturan yang dikunci (semuanya `error`):
    - `no-console` (kecuali `warn`, `error`), `no-empty`, `@typescript-eslint/no-explicit-any`, `@typescript-eslint/no-unused-vars`, `react-hooks/rules-of-hooks`, `react-hooks/exhaustive-deps`
    - Lapisan (CODING-STANDARD bagian 2): `no-restricted-imports` per folder sesuai tabel, `no-restricted-globals` untuk `fetch` di `app`, `features`, `components`, `lib`, `constants`; `../*` dilarang di `src/`
    - `no-restricted-syntax` untuk teks kode warna hex di `src/`, kecuali `src/constants/colors.js`
    - Perhatian: di flat config, aturan yang sama pada blok berikutnya **mengganti**, bukan menambah; tiap folder harus memuat daftar lengkapnya. Di `app`/`features`, larang `drizzle-orm` lewat `paths` (nama persis) agar `drizzle-orm/expo-sqlite` tetap boleh
  - Selesai bila: `cek.sh` menjalankan ketiga script dan hijau; dibuktikan sekali bahwa lint **gagal** untuk impor `@/services` di `src/components/` dan `fetch` di `src/app/` (file percobaan dihapus lagi, hasilnya dicatat di PROGRESS). Belum perlu HP
  - Belajar: isi `package.json` dan npm script | tambah script `halo` yang mencetak teks, jalankan

- [x] 1. [devops] Development build pertama di HP (F-01.11) — cek: aplikasi "Kefintrack Dev" terbuka di HP
  - File: `app.config.ts`, `package.json`
  - Langkah: applicationId per varian (ARCHITECTURE 8); `allowBackup: false`; hanya potret; pasang `expo-dev-client`; `npm run android`
  - Selesai bila: aplikasi terpasang dan teks yang diubah di komputer langsung berubah di HP
  - Belajar: Expo Go vs development build | ganti teks layar awal, lihat hot reload

- [x] 2. [mobile] Token desain, font, dan menu bawah (DESIGN 2, 3) — cek: 4 menu + tombol + tampil dengan font dan warna benar
  - File: `tailwind.config.js`, `assets/fonts/`, `src/app/(tabs)/`, `src/components/`
  - Langkah: pasang NativeWind 4; token warna dan huruf; layar kosong tiap menu; tombol + membuka sheet "Ketik" / "Scan nota" (belum aktif)
  - Selesai bila: pindah menu jalan, label dan ikon Phosphor tampil
  - Belajar: kelas NativeWind | ubah warna dan jarak satu teks

- [x] 3. [mobile] Format uang dan validasi transaksi (F-01.3, F-01.4) — cek: `npm test`
  - File: `src/lib/money.ts`, `src/lib/validate-transaction.ts`, `src/lib/errors.ts`
  - Langkah: fungsi murni dan test batas (0, 999.999.999.999, masa depan, teks 200/100)
  - Selesai bila: test lulus untuk kasus benar dan salah
  - Belajar: fungsi murni dan unit test | tambah satu test format `Rp1.000`

- [x] 4. [mobile] Database, migrasi, kategori bawaan (F-01.9) — cek: `npm test`; aplikasi tetap terbuka di HP
  - File: `src/db/`, `drizzle/`, `drizzle.config.ts`
  - Langkah: skema `categories`, `transactions`, `settings`; migrasi saat mulai + layar gagal; isi kategori bawaan sekali
  - Selesai bila: test memastikan kategori bawaan lengkap dan tidak dobel
  - Belajar: tabel, kolom, migrasi | tulis di kertas kolom tabel `transactions`, bandingkan dengan `schema.ts`

- [x] 5. [mobile] Service transaksi (F-01.1, F-01.5, F-01.6, F-01.7, F-01.11) — cek: `npm test`
  - File: `src/services/transactions.ts`
  - Langkah: tambah, ubah, hapus, daftar, detail; aturan kategori dan biaya
  - Selesai bila: test CRUD di SQLite memori lulus. `getDatabase()` dipanggil di dalam fungsi, bukan di tingkat modul (juga di task 7)
  - Belajar: query Drizzle | tambah test simpan satu pemasukan

- [x] 6. [mobile] Form tambah transaksi (F-01.1, F-01.2, F-01.3, F-01.4, F-01.5, F-01.6, M-2) — cek: simpan pengeluaran di bawah 10 detik
  - File: `src/app/transaksi-form.tsx`, `src/features/transaksi/`, `src/components/`
  - Langkah: L-07 lengkap dengan pesan error dan "Buang isian?"
  - Selesai bila: nilai awal sesuai F-01.2, nominal 0 ditolak, tersimpan memunculkan toast; ketuk "Simpan" dua kali tidak menyimpan dua kali
  - Belajar: state dan TextInput | ubah teks tombol Simpan lalu kembalikan

- [x] 7. [mobile] Daftar transaksi (F-01.1, F-01.8) — cek: transaksi task 6 tampil terkelompok per hari
  - File: `src/app/(tabs)/transaksi.tsx`, `src/features/transaksi/`
  - Langkah: L-05 dengan `useLiveQuery`; keadaan kosong, memuat, gagal
  - Selesai bila: kosong menampilkan "Belum ada transaksi" + "Tambah". Ekspor penyusun query dari `src/services/transactions.ts` untuk `useLiveQuery`
  - Belajar: FlatList/SectionList | ubah teks keadaan kosong

- [x] 8. [mobile] Detail, ubah, hapus (F-01.7) — cek: ubah dan hapus, daftar langsung mengikuti
  - File: `src/app/transaksi/[id].tsx`
  - Langkah: L-08; konfirmasi hapus
  - Selesai bila: hapus butuh konfirmasi; "Batal" tidak mengubah apa pun. Form ubah mengirim semua isian termasuk `source` (ubah mengganti seluruh isi)
  - Belajar: parameter rute | tampilkan `id` sementara di layar

- [x] 9. [mobile] Kelola kategori (F-01.9, F-01.10) — cek: tambah, ganti nama, hapus kategori yang dipakai
  - Catatan QA: daftar transaksi harus ikut berubah saat nama kategori diganti (tabel categories juga dipantau); kategori bawaan yang diganti nama tidak boleh kehilangan ikon (pakai systemKey/penanda, bukan nama); nama "constructor"/"toString" harus jatuh ke ikon Tag (Object.hasOwn)
  - File: `src/services/categories.ts`, `src/app/kategori.tsx`
  - Langkah: L-09; pindahkan ke "Lainnya" dalam satu transaksi database; lindungi kategori sistem
  - Selesai bila: nama kembar (beda huruf besar), kosong, terlalu panjang, atau tampak kembar ditolak; "Lainnya" tidak bisa dihapus; transaksi pindah ke "Lainnya"
  - Belajar: transaksi database | tambah test nama kosong

- [x] 10. [mobile] Test kasus tidak normal fase 1 (F-01.3, F-01.4, F-01.10, F-01.11) — cek: `npm test`, mode pesawat
  - File: `__tests__/`
  - Langkah: test komponen form; uji manual tanpa internet
  - Selesai bila: semua kriteria F-01 punya test atau langkah manual tercatat
  - Belajar: test komponen | baca satu test dan jelaskan tiga barisnya

- [ ] 11. [devops] Security fase 1 dan APK harian pertama (F-01.11) — cek: APK produksi terpasang di samping versi dev
  - File: `package.json` (script `apk`), `docs/DEPLOY.md`
  - Langkah: periksa izin di APK, `allowBackup`, tidak ada log data; buang izin `SYSTEM_ALERT_WINDOW`, `READ_EXTERNAL_STORAGE`, dan `WRITE_EXTERNAL_STORAGE` dari build release (mis. `android.blockedPermissions` hanya untuk varian production, karena menu dev butuh `SYSTEM_ALERT_WINDOW`) lalu verifikasi manifest APK; periksa apakah transfer antar-HP (Android 12+) perlu ditutup lewat `dataExtractionRules`; buat keystore **di luar repo**, build release, tanda tangani dengan `apksigner`
  - Selesai bila: "Kefintrack" berjalan tanpa komputer; Bos sudah mencadangkan keystore dan passwordnya
  - Belajar: tanda tangan APK | jalankan `apksigner verify --print-certs` pada APK

- [x] 52. [refaktor] Memperketat aturan lint lapisan (saran tinjauan task 0) — cek: `bash scripts/cek.sh` hijau dan file percobaan ditolak lint
  - File: `eslint.config.js`
  - Langkah: (a) larang `..` penuh dengan regex `(^|/)\.\.(/|$)`; (b) larang `globalThis.fetch` dengan `no-restricted-properties`; (c) `components/` dilarang mengimpor `@/app`; (d) pertimbangkan `linterOptions.noInlineConfig`
  - Selesai bila: (a) sampai (c) terbukti ditolak lalu file percobaan dihapus; keputusan untuk (d) dicatat di PROGRESS
  - Belajar: aturan ESLint | coba satu impor terlarang, baca pesannya, hapus lagi

- [x] 53. [mobile] Kunci mode terang dan rapikan tampilan menu (DESIGN 5, 8; QA task 2) — cek: HP mode gelap dan huruf diperbesar, tampilan tetap terbaca
  - File: `app.config.ts`, `src/components/`
  - Langkah: `userInterfaceStyle: 'light'` + `expo-system-ui` lalu build ulang; label "Pengaturan" tidak mengecil di layar 360 dp; "Scan nota" berubah warna saat ditekan; gerak tekan 100 ms; garis fokus tombol; token latar gelap sheet (lewat PR dokumen DESIGN)
  - Selesai bila: dikerjakan sebelum task 6
  - Belajar: mode terang/gelap | ubah mode HP, buka aplikasi

- [x] 54. [refaktor] Rapikan komponen task 2 (saran Miku dan Owik) — cek: `bash scripts/cek.sh` hijau, perilaku tidak berubah
  - File: `src/components/`, `src/features/navigation/`, `babel.config.js`, `__tests__/components/`
  - Langkah: pecah `onPress` tab dan JSX `BottomSheet`; docblock fungsi dalam; nama `showSubscription`, `hideSubscription`, `middleIndex`; test syarat arah usap; selidiki tombol kembali sesaat setelah + (pernah sekali keluar aplikasi)
  - Selesai bila: tidak ada test yang dilonggarkan
  - Belajar: refaktor | jalankan test sebelum dan sesudah

- [x] 55. [refaktor] Rapikan fungsi uang dan validasi (saran Miku dan Owik, task 3) — cek: `npm test`
  - File: `src/lib/`, `__tests__/lib/`
  - Langkah: pindahkan `TransactionType`, `Source`, `TransactionInput` ke `src/lib/transaction-types.ts`; docblock `constructor` `AppError`; konstanta `ONE_DAY_MS` di test; `validateTransaction` tidak melempar `TypeError` untuk `store`/`note` bukan teks, menolak `type`/`source` tak dikenal, dan `amount` kosong → `AMOUNT_REQUIRED`
  - Selesai bila: dikerjakan sebelum task 5. Untuk task 6: isian toko/keterangan diberi `maxLength` dari konstanta, biaya kosong dikirim `undefined` atau 0 dan dibatasi. Untuk task 5: pangkas teks dengan `store?.trim()` (bisa `null`). Untuk task 25 dan 38: pastikan data berupa objek, dan `fee: null` masih ditolak
  - Belajar: data dari luar tidak selalu sesuai tipe | tambah satu test `type` tak dikenal

- [x] 56. [refaktor] Rapikan lapisan database (saran Miku dan Owik, task 4) — cek: `npm test`
  - File: `src/db/`, `src/lib/`, `src/constants/`, `src/features/database/`, `__tests__/`
  - Langkah: satu konstanta `as const` untuk jenis transaksi/sumber/kategori; kode error diketik `ErrorCode`; `openDatabaseSync` gagal tetap menampilkan "Coba lagi"; test `toNameKey`, seed gagal di tengah, dan `drizzle/migrations.js`; fungsi `toMigrationKey` di test migrasi. Putuskan sebelum task 5: perlu `CHECK` di skema (nominal, panjang note) atau cukup validasi aplikasi
  - Selesai bila: dikerjakan sebelum task 5. Task 9 menolak nama kosong/terlalu panjang/tampak kembar dan melindungi "Lainnya"; task 38 menolak backup tanpa kategori "Lainnya"
  - Belajar: satu sumber kebenaran | cari di mana jenis transaksi ditulis dua kali

- [x] 57. [refaktor] Kunci perilaku service transaksi (saran Owik, task 5) — cek: `npm test`
  - File: `src/services/transactions.ts`, `__tests__/services/`
  - Langkah: test urutan untuk waktu yang sama dan gagal tulis saat ubah; tolak `categoryId` bukan angka dan rentang terbalik; putuskan apakah id terhapus boleh dipakai ulang (bila tidak, perlu migrasi)
  - Selesai bila: dikerjakan sebelum task 8
  - Belajar: test sebagai pengunci perilaku | hapus sementara urutan `id`, lihat test gagal

- [x] 58. [dokumen] Token latar gelap sheet (DESIGN; sisa task 53) — cek: token ada di DESIGN dan dipakai sheet
  - File: `docs/DESIGN.md` (PR dokumen, disetujui Bos), `src/constants/colors.js`, `src/components/bottom-sheet.tsx`
  - Langkah: tetapkan warna latar di balik sheet (sekarang `text` 40%), lalu pakai tokennya
  - Selesai bila: tidak ada warna latar sheet di luar token
  - Belajar: token desain | cari di DESIGN nama warna yang dipakai tombol

- [x] 59. [mobile] Id transaksi tidak dipakai ulang (keputusan Bos) — cek: `npm test`
  - File: `src/db/schema.ts`, `drizzle/` (migrasi baru), `__tests__/db/`
  - Langkah: `AUTOINCREMENT` pada `transactions.id`; migrasi baru tanpa mengedit yang lama; uji dengan data berisi
  - Selesai bila: data lama utuh sesudah migrasi; id yang dihapus tidak muncul lagi
  - Belajar: migrasi database | baca file SQL migrasi baru, cari langkah menyalin data

- [ ] 60. [mobile] Tombol kembali sesaat setelah + (temuan task 54) — cek: di HP, tekan + lalu langsung kembali; aplikasi tidak keluar
  - File: `src/components/bottom-sheet.tsx`, `__tests__/components/`
  - Langkah: pasang pendengar `BackHandler` selama sheet terbuka
  - Selesai bila: diuji di HP
  - Belajar: tombol kembali Android | coba tekan kembali di sheet

- [ ] 61. [refaktor] Saran Miku task 6-7 (boleh ditunda)
  - File: `src/features/transaksi/`, `src/lib/date-time.ts`
  - Langkah: pecah `TransactionFields` dan `TransactionListContent`; nama `date`/`day` dan `dated` diperjelas; `date-time-field` memakai `useNow`
  - Selesai bila: `cek.sh` hijau tanpa perubahan perilaku selain label hari yang tidak basi
  - Belajar: memecah komponen | pindahkan satu bagian ke komponen sendiri

- [ ] 62. [mobile] Temuan QA task 6-7
  - File: `src/lib/money.ts`, `src/features/transaksi/`, `src/features/tambah/add-options-sheet.tsx`
  - Langkah: tempel "1.500,50" tidak boleh menjadi 150050; ketuk "Tambah"/"Ketik" dua kali hanya membuka satu form; label "Hari ini" berganti setelah tengah malam; toko berisi karakter lebar nol dianggap kosong; pesan jam masa depan terlihat saat keyboard terbuka
  - Selesai bila: tiap kasus punya test; pesan jam dicek di HP
  - Belajar: membersihkan input | tambah satu kasus di test money

- [ ] 63. [refaktor] Daftar transaksi dimuat bertahap (di HP 10.001 baris: 1.352 ms, target 1 detik)
  - File: `src/services/transactions.ts`, `docs/API.md`
  - Langkah: atur paginasi di API.md lewat persetujuan Bos, lalu terapkan
  - Selesai bila: daftar tidak memuat semua baris sekaligus
  - Belajar: limit dan offset | coba ubah ukuran halaman

- [ ] 64. [mobile] Hapus kategori yang dipakai banyak transaksi tidak membuat daftar macet (QA T2, sebelum task 16)
  - File: `src/features/transaksi/use-transaction-list.ts`, `src/services/categories.ts`
  - Langkah: ukur dulu di HP dengan ribuan transaksi; gabungkan kejadian perubahan bila memang dibaca ulang per baris
  - Selesai bila: daftar tetap responsif dan hasil ukur dicatat
  - Belajar: live query | hitung berapa kali query jalan

- [ ] 65. [mobile] Temuan QA task 8-9 (boleh ditunda)
  - File: `src/features/transaksi/category-picker.tsx`, `src/lib/category-name.ts`
  - Langkah: menghapus kategori terpilih tidak memicu "Buang isian?"; tolak nama yang tampak sama karena karakter lebar nol atau hanya tanda aksen
  - Selesai bila: tiap kasus punya test
  - Belajar: normalisasi teks | tambah satu nama di test

- [ ] 66. [refaktor] Saran Miku task 9 (boleh ditunda)
  - File: `src/features/kategori/`, `src/features/transaksi/`, `src/components/`
  - Langkah: hitungan huruf dialog sama dengan validasi; kode error khusus nama kepanjangan (API.md, perlu persetujuan Bos); `console.warn` saat live query kategori gagal; satukan footer tombol dan kotak ikon; pindahkan bagian bersama agar fitur tidak saling impor; pecah komponen panjang
  - Selesai bila: `cek.sh` hijau
  - Belajar: komponen bersama | pindahkan satu komponen

- [ ] 67. [refaktor] Sisa tinjauan script APK (boleh ditunda)
  - File: `tools/`
  - Langkah: keystore/kata sandi salah diketahui sebelum build penuh (QA Q5); pemeriksa APK menolak `networkSecurityConfig` dan skema berupa referensi resource (Q8); pecah `findManifestProblems`; `verifyApk` mengembalikan versi sebagai data
  - Selesai bila: tiap perubahan punya test
  - Belajar: validasi di awal | baca satu test di __tests__/tools

## Fase 2: Dashboard (F-02)

- [x] 12. [mobile] Perhitungan periode dan total (F-02.1, F-02.3, F-01.5, F-01.6) — cek: `npm test`
  - File: `src/lib/period.ts`, `src/services/summary.ts`
  - Langkah: rentang hari/minggu Senin/bulan/tahun; total dan rincian kategori
  - Selesai bila: test batas tengah malam dan akhir bulan lulus; rincian = total
  - Belajar: `Date` dan epoch | hitung di kertas minggu yang memuat hari ini

- [x] 13. [mobile] Beranda: periode dan kartu total (F-02.1, F-02.2, F-02.4, F-02.5) — cek: ganti periode dan geser, angka cocok dengan daftar
  - File: `src/app/(tabs)/index.tsx`, `src/features/beranda/`
  - Langkah: L-04 urutan 3-5; kosong dan gagal
  - Selesai bila: mulai di Bulanan; gagal baca menampilkan "Coba lagi", bukan `Rp0`
  - Belajar: `useState` untuk pilihan | ubah periode awal ke Harian lalu kembalikan

- [x] 14. [mobile] Sapaan dan nama panggilan (F-02.6, F-02.7, F-02.8) — cek: ubah nama di Pengaturan, Beranda ikut berubah
  - File: `src/services/settings.ts`, `src/app/(tabs)/pengaturan.tsx`, `src/features/beranda/`
  - Langkah: avatar + sapaan sesuai jam; isian "Nama panggilan" (awal "Bayu", maks 20)
  - Selesai bila: nama kosong ditolak; nama bertahan setelah aplikasi ditutup
  - Belajar: simpan pengaturan di tabel key-value | tambah test sapaan jam 11.00

- [x] 15. [mobile] Grafik bulat dan rincian kategori (F-02.3) — cek: jumlah rincian sama dengan total
  - File: `src/features/beranda/`
  - Langkah: donat `react-native-svg`, pilihan Pengeluaran/Pemasukan, "Kategori lain" bila lebih dari 6
  - Selesai bila: periode kosong menampilkan lingkaran abu dan "Belum ada transaksi"
  - Belajar: SVG dasar | ubah ketebalan cincin

- [x] 16. [mobile] Test, security, dan performa fase 2 (F-02.1 sampai F-02.8) — cek: isi 10.000 transaksi di varian dev, Beranda dan daftar maksimal 1 detik
  - File: `src/db/seed-dev.ts`, `__tests__/`
  - Langkah: skrip data uji (tidak bisa jalan di varian produksi); test tidak normal; cek tidak ada data di log
  - Selesai bila: target waktu tercapai atau temuan dicatat sebagai task
  - Belajar: indeks database | baca indeks `occurred_at` di skema

- [ ] 68. [mobile] Temuan QA task 12-15 (boleh ditunda, P2 perlu keputusan Bos)
  - File: `src/features/beranda/`
  - Langkah: putuskan periode yang dibuka saat ganti jenis periode (P2) lalu pastikan tahun baru ikut pindah (P3); cek di HP jumlah sangat besar tidak mendesak nama kategori (P4)
  - Selesai bila: tiap perubahan punya test
  - Belajar: state periode | pindah jenis periode dan catat hasilnya

- [ ] 69. [refaktor] Saran Miku task 12-15 (boleh ditunda)
  - File: `src/features/`, `src/lib/`, `src/components/`
  - Langkah: pecah fungsi panjang Beranda dan nama panggilan; satukan `CENTERED_TEXT` dan `READ_ERROR_CODE`; pindahkan `useNow`, `useNickname`, `TABULAR_NUMBERS` ke tempat bersama; `getPeriodBounds`, `HOURS_PER_DAY`; hitungan huruf nama panggilan sama dengan validasi; samakan avatar dan gradasi dengan DESIGN (perlu persetujuan Bos)
  - Selesai bila: `cek.sh` hijau
  - Belajar: komponen bersama | pindahkan satu konstanta

## Fase 3: Kunci keamanan (F-03)

- [x] 17. [mobile] Service PIN (F-03.1, F-03.4, F-03.8) — cek: `npm test`
  - File: `src/services/auth.ts`
  - Langkah: hash + salt di SecureStore; 5 kali salah tahan 30 detik
  - Catatan S-03: plugin `expo-secure-store` juga mengisi `dataExtractionRules`; pasang dengan `configureAndroidBackup: false`, lalu prebuild dan cek manifest
  - Selesai bila: hitungan bertahan setelah mulai ulang (test)
  - Belajar: hash vs teks asli | ubah PIN di test, lihat hash berubah

- [x] 18. [mobile] Layar buat PIN dan layar kunci (F-03.1, F-03.2, F-03.4) — cek: tutup aplikasi, buka lagi; tinggal 1 menit
  - File: `src/app/_layout.tsx`, `src/features/kunci/`
  - Langkah: L-01, L-02; gerbang kunci dan pewaktu latar belakang
  - Selesai bila: tanpa data sebelum PIN benar; isian form tidak hilang setelah buka kunci; tampil maksimal 2 detik
  - Belajar: AppState | ubah batas jadi 10 detik untuk uji, kembalikan

- [x] 19. [mobile] Sidik jari/wajah (F-03.3, F-03.5) — cek: aktifkan di Pengaturan, buka dengan sidik jari
  - File: `src/services/auth.ts`, pengaturan, layar kunci
  - Langkah: saklar dengan alasan bila tidak bisa; jendela biometrik otomatis
  - Selesai bila: gagal biometrik tetap bisa PIN
  - Belajar: izin dan kemampuan HP | cek teks alasan di test

- [x] 20. [mobile] Ganti PIN dan lupa PIN (F-03.6, F-03.7, F-03.8) — cek: di varian dev, jalankan ketiga alur
  - File: `src/features/kunci/` (Lupa PIN tampil di dalam gerbang kunci, bukan rute), `src/app/ganti-pin.tsx`, `src/services/auth.ts`
  - Langkah: L-03; konfirmasi 2 kali; `eraseAllData` (database, foto, SecureStore)
  - Selesai bila: setelah hapus, aplikasi seperti baru; lewat biometrik data tetap ada
  - Belajar: urutan operasi berbahaya | tulis apa saja yang terhapus, cocokkan dengan kode

- [x] 21. [mobile] Test dan security fase 3 (F-03.1 sampai F-03.8) — cek: `npm test` + checklist Memeng
  - File: `__tests__/`
  - Langkah: coba lewati kunci (deeplink, tombol kembali, notifikasi); periksa log dan penyimpanan
  - Selesai bila: tidak ada jalan masuk tanpa PIN/biometrik
  - Belajar: berpikir seperti penyerang | usulkan satu cara menembus, lalu coba

- [ ] 70. [refaktor] Saran Miku task 17-20 (boleh ditunda)
  Rincian: helper toLockedUntil di auth.ts (rumus ditulis 3 kali); pecah auth.ts menjadi pin, biometric, erase-data; hapus hasPin bila tak dipakai (beserta baris API.md); betulkan komentar kepala auth.ts soal isi SecureStore; pecah fungsi di atas 30 baris (PinPadScreen, useLockGate, usePinCheck, CreatePinScreen, useEraseData, ForgotPinScreen); satukan penyusunan pesan tahanan (use-pin-check, use-pin-reset); pindahkan judul Keamanan ke SECURITY_TEXT.group; impor ikon per file di database-gate.tsx.
  - File: `src/features/kunci/`, `src/features/pengaturan/`, `src/services/auth.ts`
  - Langkah: terapkan temuan Saran dari tinjauan Miku fase 3
  - Selesai bila: `cek.sh` hijau, perilaku tidak berubah
  - Belajar: refaktor | jalankan test sebelum dan sesudah

## Fase 4: Scan nota (F-04)

- [ ] 71. [refaktor] Saran Miku task 22 (boleh ditunda)
  Rincian: komponen ApiKeyField (TextField + tombol mata) dan hook useSaveApiKey supaya fungsi di bawah 30 baris; komponen ReadFailedRetry (blok gagal baca tersalin 3 kali) dan SettingsGroup; perjelas komentar `value` di use-api-key-form.ts; tambahkan aturan duplikasi ke CODING-STANDARD (butuh persetujuan Bos).

- [ ] 72. [mobile] Temuan QA task 22 yang ditunda (ringan)
  Rincian: T22-4 ketikan saat penyimpanan tertimpa; T22-5 tanpa batas panjang key; T22-6 gagal baca SecureStore permanen menghalangi key baru; T22-7 key lama di memori setelah hapus data gagal sebagian; test ketuk ganda `isSaveLocked`. T22-8 teks error format key menyebut Gemini padahal belum dihubungi (perlu teks baru di DESIGN, persetujuan Bos). T22-3 (tempelan tersisip, tanda kutip atau awalan `GEMINI_API_KEY=`) ditangani di task 23.

- [ ] 73. [mobile] Temuan tinjauan task 23 yang ditunda (ringan)
  Rincian: T23-3 toast tak terlihat bila terkunci sebelum jawaban datang; T23-4 pesan gagal simpan tidak menyebut key sah; T23-5 404/5xx hanya "Gagal. Coba lagi."; T23-6 awalan key terbuang pada key sangat panjang. Saran Miku: satukan teks KEY_MISSING/KEY_INVALID, validasi badan error sebagai `unknown` di gemini.ts, komentar panjang di use-api-key-test.ts.

- [ ] 74. [mobile] Temuan tinjauan task 24 yang ditunda (ringan)
  Rincian: ketuk ganda "Tutup"; pecah use-camera-access.ts dan use-photo-capture.ts (di atas 30 baris); satukan teks "Coba lagi" ganda. Cek di HP: `onCameraReady` benar-benar terpanggil.

- [ ] 75. [refaktor] Temuan tinjauan task 25 yang ditunda (ringan)
  Rincian: T25-3 scan dibatalkan tanpa pesan saat pindah aplikasi (perilaku dibiarkan, pesan bisa ditambah bila Bos mau); fitur scan dan transaksi saling impor (teruskan kepala form sebagai prop `header`); pecah use-receipt-scan.ts, use-scan-session.ts, dan `postToGemini`. Di test: pindahkan `useRealTimers` (api-key.test) dan `mockRestore` (scan-flow.test) ke `afterEach`.

- [ ] 76. [mobile] Temuan tinjauan task 26 yang ditunda (ringan)
  Rincian: T26-1 penyimpanan HP penuh membuat hasil scan tak bisa disimpan tanpa foto; T26-2 foto yatim bila aplikasi mati di tengah simpan/hapus (tidak ada pembersih selain "Hapus data"). Saran Miku: hook useSaveTransaction; pecah createPinchZoom; pindahkan tipe ScanResult ke lib/.

- [ ] 77. [mobile] Temuan security fase 4 yang ditunda (rendah)
  Rincian: F4-01 sapu foto nota yang tidak dirujuk transaksi mana pun (sekaligus T26-2); F4-04 matikan kamera saat layarnya tertutup layar lain (cek dulu di HP). Sebelum APK harian: pastikan APK tidak memuat datatransport/BarcodeRegistrar dan izinnya sesuai S-01.

- [ ] 78. [mobile] F4-02: export menulis teks (mis. nama toko) sebagai teks, bukan rumus Excel. **Wajib digabung ke task export fase 7.**

- [x] 22. [mobile] API key di Pengaturan (F-04.9) — cek: simpan key, tutup, buka, masih ada dan tersembunyi
  - File: pengaturan, `src/services/settings.ts`
  - Langkah: isian tersembunyi + tombol lihat, simpan di SecureStore
  - Selesai bila: key tidak muncul di log atau repo
  - Belajar: SecureStore | buat API key gratis di AI Studio

- [x] 23. [mobile] Klien Gemini dan "Tes API key" (F-04.6, F-04.8, F-04.9) — cek: tes dengan key benar, salah, dan mode pesawat
  - File: `src/services/gemini.ts`
  - Langkah: `fetch` + timeout 30 detik + peta error
  - Selesai bila: tiap penyebab punya pesan sendiri (test dengan `fetch` tiruan)
  - Belajar: status HTTP | tambah test untuk 429

- [x] 24. [mobile] Kamera dan pengecilan foto (F-04.1, F-04.6) — cek: potret, pratinjau tampil; tolak izin
  - File: `src/app/kamera.tsx`, `src/services/photos.ts`
  - Langkah: L-10; izin saat dibutuhkan; 1280 px JPEG 70%
  - Selesai bila: ditolak menampilkan tombol "Buka pengaturan HP"
  - Belajar: izin Android | cabut izin kamera lalu coba lagi

- [x] 25. [mobile] Nota menjadi isi form (F-04.1, F-04.2, F-04.4, F-04.5, F-04.6) — cek: scan 1 nota asli
  - File: `src/services/scan.ts`, `src/features/scan/`
  - Langkah: prompt dan skema JSON; validasi; isi form; "Catat manual" / "Foto ulang"
  - Selesai bila: tidak ada yang tersimpan sebelum "Simpan"; bukan nota → total kosong
  - Belajar: JSON berskema | ubah contoh keterangan di prompt, bandingkan

- [x] 26. [mobile] Simpan foto, lihat foto, peringatan ganda (F-04.2, F-04.3, F-04.7) — cek: simpan hasil scan dua kali
  - File: `src/services/photos.ts`, form, detail
  - Langkah: foto permanen saat Simpan, dihapus bersama transaksi; dialog "Mungkin sudah tercatat"
  - Selesai bila: foto bisa diperbesar; "Batal" tidak menyimpan. Termasuk `findSameAmountOnDate` dan hapus foto di `deleteTransaction` (API.md)
  - Belajar: file di ruang aplikasi | pastikan foto hilang setelah transaksi dihapus

- [ ] 27. [mobile] Test dan security fase 4 (F-04.1 sampai F-04.9) — cek: `npm test`, scan selesai maksimal 10 detik
  - File: `__tests__/`
  - Langkah: jawaban Gemini rusak/aneh; key tidak di URL atau log; foto sementara terhapus
  - Selesai bila: semua pesan gagal DESIGN teruji; kuota gratis dicatat
  - Belajar: jangan percaya data luar | buat satu jawaban palsu di test

## Fase 5: Notifikasi Livin' (F-05)

**Prasyarat wajib, task 28-35 tidak boleh dimulai sebelum ada:** screenshot notifikasi Livin' **asli** dari bilah atas HP untuk uang masuk, transfer keluar, dan bayar QRIS (nama, nomor rekening, referensi ditutup). Sertakan teks lengkap saat notifikasi dibuka penuh. Bila belum ada, kerjakan fase 6 dulu.

- [ ] 28. [mobile] Parser teks Livin' (F-05.1, F-05.5, F-05.7) — cek: `npm test`
  - File: `src/lib/livin-parser.ts`
  - Langkah: contoh dari screenshot sebagai data uji; sensor nomor rekening/referensi
  - Selesai bila: tiga jenis terbaca; promo dan OTP ditolak
  - Belajar: regex dasar | tambah satu contoh promo di test

- [ ] 29. [mobile] Modul native pembaca notifikasi (F-05.1, F-05.7, F-05.9) — cek: notifikasi asli atau tiruan masuk kotak masuk saat aplikasi ditutup
  - File: `modules/livin-listener/`
  - Langkah: `NotificationListenerService`, saring paket dan pola, kotak masuk, ingat kunci, baca ulang saat tersambung
  - Selesai bila: aplikasi lain dan promo tidak tersimpan; jalan tanpa internet
  - Belajar: service Android | jelaskan alur 4 langkah ARCHITECTURE 7 dengan kata sendiri

- [ ] 30. [mobile] Notifikasi "menunggu dicek" (F-05.2) — cek: notifikasi muncul tanpa nominal
  - File: `modules/livin-listener/`
  - Langkah: channel notifikasi; ketuk membuka aplikasi lewat layar kunci
  - Selesai bila: teks tepat "Ada transaksi menunggu dicek"
  - Belajar: channel notifikasi | lihat channel di Info aplikasi

- [ ] 31. [mobile] Antrean dan daftarnya (F-05.1) — cek: item tampil, total Beranda belum berubah
  - File: `src/db/`, `src/services/queue.ts`, `src/app/antrean.tsx`
  - Langkah: migrasi `queue_items`; `importInbox`; L-11 dan spanduk
  - Selesai bila: item tidak dobel setelah buka berulang
  - Belajar: kunci unik | impor item sama dua kali di test

- [ ] 32. [mobile] Cek, setujui, tolak (F-05.3, F-05.4, F-05.5, F-05.8) — cek: setujui satu, tolak satu
  - File: `src/app/antrean/[id].tsx`, `src/services/queue.ts`
  - Langkah: L-12; setujui dalam satu transaksi database; peringatan ganda
  - Selesai bila: tanpa nominal/jenis ditolak; teks asli hilang setelah diputuskan
  - Belajar: semua berhasil atau semua batal | baca `approveQueueItem`

- [ ] 33. [mobile] Status akses dan panduan (F-05.6) — cek: matikan akses, buka aplikasi
  - File: `src/app/panduan-notifikasi.tsx`, spanduk, pengaturan
  - Langkah: L-15; izin kirim notifikasi; tombol pengaturan
  - Selesai bila: spanduk "Baca notifikasi tidak aktif" muncul dan hilang sesuai status; nama menu Infinix dicocokkan
  - Belajar: setelan khusus Android | ikuti panduannya sendiri

- [ ] 34. [mobile] Test dan security fase 5 (F-05.1 sampai F-05.9) — cek: `npm test` + uji HP (aplikasi ditutup, restart HP, baterai)
  - File: `__tests__/`
  - Langkah: notifikasi palsu dari aplikasi lain; isi penyimpanan tanpa nomor rekening; modul tidak diekspor ke aplikasi lain
  - Selesai bila: hasil uji di HP dicatat, termasuk yang terlewat
  - Belajar: hak minimum | sebutkan data apa yang dilihat aplikasi dan mana yang disimpan

- [ ] 35. [devops] APK harian berisi fase 1-5 (F-05.1, F-05.9) — cek: transaksi Livin' asli masuk antrean di aplikasi harian
  - File: `docs/DEPLOY.md`
  - Langkah: build release, pasang menimpa (tanpa uninstall), aktifkan akses notifikasi
  - Selesai bila: data lama tetap ada
  - Belajar: update vs pasang baru | cek jumlah transaksi sebelum dan sesudah

## Fase 6: Backup Google Drive (F-06)

- [ ] 36. [devops] Proyek Google Cloud (F-06.1) — cek: layar persetujuan berstatus "In production"
  - File: `docs/DEPLOY.md`
  - Langkah: aktifkan Drive API; OAuth client Android untuk dua applicationId (SHA-1 debug dan keystore Bos); scope `drive.file` saja
  - Selesai bila: dua client terdaftar, biaya Rp0
  - Belajar: OAuth dan scope | baca izin yang diminta layar persetujuan

- [ ] 37. [mobile] Hubungkan akun Google (F-06.1, F-06.3) — cek: nama akun tampil di Pengaturan
  - File: `src/services/google-auth.ts`
  - Langkah: pasang pustaka, ambil token; buktikan jalan sebelum lanjut (cadangan: ARCHITECTURE 10)
  - Selesai bila: token didapat tanpa di-log; batal login tidak membuat error
  - Belajar: access token | cabut akses di akun Google, hubungkan lagi

- [ ] 38. [mobile] Isi file backup dan pulihkan di database (F-06.4, F-06.5) — cek: `npm test`
  - File: `src/services/backup-file.ts`
  - Langkah: buat JSON; validasi seluruhnya; ganti data dalam satu transaksi
  - Selesai bila: file rusak/terpotong tidak mengubah data; backup tanpa kategori "Lainnya" ditolak; nama panggilan ikut
  - Catatan S-03: backup Drive adalah satu-satunya jalan memindahkan data ke HP baru, jadi pulihkan harus jalan pada database kosong di pemasangan baru; data SecureStore dan foto nota tidak ikut (DEPLOY.md "Pindah HP")
  - Belajar: validasi sebelum menulis | rusak satu karakter file di test

- [ ] 39. [mobile] Backup sekarang (F-06.1, F-06.3) — cek: file muncul di Drive; mode pesawat
  - File: `src/services/drive.ts`, `src/services/backup.ts`, pengaturan
  - Langkah: unggah, catat waktu, simpan 7 terbaru, peringatan 3 hari
  - Selesai bila: gagal menampilkan penyebab dan "Data di HP tetap aman", waktu tidak berubah
  - Belajar: REST upload | buka file backup di Drive, cari satu transaksi

- [ ] 40. [mobile] Layar pulihkan (F-06.4, F-06.5, F-06.6, F-03.7) — cek: di varian dev, hapus data lalu pulihkan
  - File: `src/app/pulihkan.tsx`
  - Langkah: L-16 dengan konfirmasi; uji setelah pasang ulang
  - Selesai bila: kosong menampilkan "Belum ada backup"; data kembali sama
  - Belajar: backup baru berguna bila bisa dipulihkan | bandingkan jumlah sebelum dan sesudah

- [ ] 41. [mobile] Backup otomatis (F-06.2) — cek: set waktu backup lama (dev), buka aplikasi
  - File: `src/services/auto-backup.ts`
  - Langkah: `expo-background-task` + cek saat dibuka; saklar
  - Selesai bila: jalan bila sudah 24 jam, tidak jalan bila belum; hasil uji latar belakang dicatat
  - Belajar: tugas latar belakang tidak tepat waktu | ubah batas jam di test

- [ ] 42. [mobile] Test dan security fase 6 (F-06.1 sampai F-06.6) — cek: `npm test` + checklist Memeng
  - File: `__tests__/`
  - Langkah: PIN/API key/token tidak ada di file backup; 401 dan Drive penuh
  - Selesai bila: semua kriteria F-06 teruji
  - Belajar: data sensitif | cari "AIza" di file backup

## Fase 7: Export (F-07)

- [ ] 43. [mobile] Data report dan file Excel (F-07.1, F-07.4, F-07.6) — cek: `npm test`, buka hasil di Excel
  - File: `src/services/export.ts`
  - Langkah: baris + total dari `getTotals`; angka bertipe angka berformat Rupiah
  - Selesai bila: total sama dengan Beranda untuk rentang sama; kosong tidak membuat file
  - Belajar: format sel vs nilai | jumlahkan kolom nominal di Excel

- [ ] 44. [mobile] PDF dan layar export (F-07.2, F-07.3, F-07.4, F-07.5) — cek: buat dan bagikan kedua file
  - File: `src/services/export.ts`, `src/app/export.tsx`
  - Langkah: HTML A4 lewat `expo-print` (teks di-escape); L-17; menu bagikan
  - Selesai bila: tanggal terbalik ditolak; penyimpanan penuh tidak menyisakan file rusak
  - Belajar: HTML untuk cetak | ubah judul report

- [ ] 45. [mobile] Test dan security fase 7 (F-07.1 sampai F-07.6) — cek: `npm test`, mode pesawat
  - File: `__tests__/`
  - Langkah: keterangan berisi `<script>` atau `=1+1` tetap teks; file sementara lama dibersihkan
  - Selesai bila: semua kriteria F-07 teruji
  - Belajar: injeksi lewat isi data | coba keterangan `=1+1`

## Fase 8: Chatbot (F-08)

- [ ] 46. [mobile] Periode dan jawaban baku (F-08.1, F-08.2, F-08.3, F-08.5) — cek: `npm test`
  - File: `src/lib/chat-period.ts`, `src/lib/chat-answer.ts`
  - Langkah: aturan tahun dan bulan berjalan; susun kalimat dari hasil hitung
  - Selesai bila: jawaban menyebut tahun; kosong tanpa angka karangan
  - Belajar: aplikasi yang berhitung, bukan AI | tambah test bulan yang belum lewat

- [ ] 47. [mobile] Niat dan pencarian lewat Gemini (F-08.1, F-08.2, F-08.3, F-08.5, F-08.6, F-08.7) — cek: `npm test` dengan jawaban tiruan
  - File: `src/services/chat.ts`
  - Langkah: dua langkah API.md 5; hanya fungsi baca
  - Selesai bila: minta ubah data tidak mengubah apa pun; niat tak dikenal ditolak
  - Belajar: prompt injection | tulis satu kalimat jebakan baru

- [ ] 48. [mobile] Layar Tanya (F-08.1, F-08.8) — cek: tanya total bulan ini, cocok dengan Beranda
  - File: `src/app/(tabs)/tanya.tsx`, `src/features/tanya/`
  - Langkah: L-13; contoh; "Coba lagi"
  - Selesai bila: jawaban maksimal 15 detik; riwayat hilang setelah aplikasi ditutup
  - Belajar: state di memori | tutup aplikasi, lihat riwayat

- [ ] 49. [mobile] Report lewat chatbot (F-08.4) — cek: "buatkan report excel dan pdf transaksi bulan maret"
  - File: `src/services/chat.ts`, `src/features/tanya/`
  - Langkah: panggil `exportReport`; kartu file dengan "Bagikan"
  - Selesai bila: dua file dibuat; bulan kosong tidak membuat file
  - Belajar: memakai ulang service | bandingkan dengan export fase 7

- [ ] 50. [mobile] Test dan security fase 8 (F-08.1 sampai F-08.8) — cek: 10 pertanyaan jebakan ditolak semua
  - File: `__tests__/`, `docs/QA.md`
  - Langkah: jebakan termasuk perintah di keterangan transaksi; cek data yang dikirim hanya periode dan kolom yang diizinkan
  - Selesai bila: 10/10 ditolak; data terkirim sesuai PRD
  - Belajar: batas jaminan AI | jalankan 2 jebakan buatan sendiri

- [ ] 51. [devops] Rilis lengkap versi pertama (F-03.2, F-07.6, F-06.1) — cek: APK final menimpa aplikasi harian, data tetap
  - File: `docs/DEPLOY.md`, `README.md`
  - Langkah: backup dulu, build release, pasang; tulis cara rollback (pasang APK sebelumnya + pulihkan)
  - Selesai bila: semua menu jalan di aplikasi harian
  - Belajar: rencana rollback | simpan APK versi sebelumnya
