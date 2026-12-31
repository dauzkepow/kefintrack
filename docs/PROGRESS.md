# Progres

## Status saat ini
Fase 4 (task 22-26) selesai di branch `task/22-fase4-scan-nota`. Task 27: test dan pemeriksaan keamanan selesai (990 test, tidak ada temuan kritis/tinggi/sedang). PR dibuat atas permintaan Bos yang sedang tidak di lokasi. Belum: angka kuota gratis Gemini dan uji scan di HP (maksimal 10 detik); task 27 belum dicentang. Sisa lama: task 60, 62, 63, 64, dan APK harian (task 11, keystore ditunda Bos).

## Riwayat
### [2026-12-30] Task 27 bagian test (Mbot)
- Dikerjakan: test jawaban Gemini dan badan error yang aneh, batas total, key tidak tampil atau tercatat saat scan gagal (tidak ada yang tersimpan), foto sementara terhapus setelah simpan dan saat aplikasi dimulai, "Tes API key" tanpa jawaban 30 detik, penampil foto tersembunyi saat terkunci (T26-3).
- File diubah: __tests__/ saja (1 file baru, 6 diubah), docs/PROGRESS.md. Kode aplikasi tidak disentuh; tidak ditemukan bug baru.
- Hasil uji: `bash scripts/cek.sh` hijau, 990 test lulus, `fetch` tiruan.
- Belum selesai: pemeriksaan keamanan (agent security), batas 10 detik di HP, pencatatan kuota gratis Gemini.

### [2026-12-30] Task 26 — Simpan foto, lihat foto, peringatan ganda (Mbot)
- Dikerjakan: foto nota disimpan permanen saat "Simpan" (folder dokumen `receipts/`), dibuang lagi bila gagal simpan, ikut terhapus bersama transaksi dan "Hapus data"; foto kecil di form dan detail bisa dibuka layar penuh, dicubit, dan digeser; "Foto tidak ditemukan"; dialog "Mungkin sudah tercatat".
- File diubah: src/services/ (photos, transactions, auth), src/components/, src/features/transaksi/, src/features/scan/, src/lib/zoom.ts, src/constants/texts.ts, __tests__/, docs/API.md, docs/PROGRESS.md
- Keputusan (mohon dicek Bos): peringatan ganda hanya untuk hasil scan, bukan catat manual atau ubah; yang dibandingkan jenis dan nominal tanpa biaya; cubit memakai `PanResponder` bawaan, tanpa paket baru.
- Hasil uji: `bash scripts/cek.sh` hijau, file system tiruan. Belum dicoba di HP. Tidak ada modul native atau paket baru.
- Belum selesai: tinjauan Miku dan Owik; test dan security fase 4 (task 27).

### [2026-12-30] Task 25 — Nota menjadi isi form (Mbot)
- Dikerjakan: foto dikirim ke Gemini dengan prompt dan skema JSON; jawaban diperiksa sebagai data tak dipercaya; form tambah terisi (sumber "Scan nota") dengan foto kecil dan "Periksa dulu sebelum disimpan"; total tidak terbaca membuka form kosong dengan "Foto ulang"; pesan gagal per penyebab; batal, terkunci, di belakang, atau keluar memutus permintaan dan membuang foto. T24-3 dan penghapusan foto asli sebelum `release` diperbaiki.
- File diubah: src/features/scan/, src/features/transaksi/, src/services/ (scan, gemini, photos), src/lib/validate-receipt.ts, src/constants/, tailwind.config.js, __tests__/, docs/API.md, docs/PROGRESS.md
- Foto sementara: hidup selama form hasil scan terbuka, dihapus saat form ditutup (juga sesudah "Simpan"). Belum disimpan permanen sampai task 26.
- Keputusan (mohon dicek Bos): terkunci atau aplikasi di belakang saat "Membaca nota..." membatalkan scan; error server lain (500, 503, 404) menampilkan "Gagal. Coba lagi." dan hanya jawaban 2xx yang rusak atau bukan nota yang membuka form dengan total kosong (Bos, T25-1); setiap pesan gagal juga punya "Foto ulang"; foto kecil belum bisa diperbesar (task 26).
- Hasil uji: `bash scripts/cek.sh` hijau, `fetch` tiruan. Belum dicoba dengan Gemini asli atau di HP.
- Belum selesai: simpan foto, lihat foto, peringatan ganda (task 26).

### [2026-12-30] Task 24 — Kamera dan pengecilan foto (Mbot)
- Dikerjakan: "Scan nota" membuka layar kamera (L-10); izin diminta saat layar dibuka; ditolak menampilkan "Buka pengaturan HP"; foto 1280 px JPEG 70% tampil diam dengan "Batal"; kamera mati selama terkunci atau di belakang; foto sementara dihapus saat batal, tutup, gagal, dan saat aplikasi dimulai.
- File diubah: src/app/, src/features/scan/, src/features/tambah/, src/services/photos.ts, src/constants/texts.ts, src/lib/system-path.ts, app.config.ts, tailwind.config.js, tools/apk-checks.js, package.json, package-lock.json, __tests__/, docs/API.md, docs/PROJECT.md, docs/PROGRESS.md
- Keputusan: mikrofon dan barcode scanner dimatikan di plugin; APK harian yang meminta `RECORD_AUDIO` ditolak pemeriksa. "Batal" setelah memotret kembali ke kamera (DESIGN tidak menyebut; mohon dicek Bos).
- Hasil uji: `bash scripts/cek.sh` hijau; manifest gabungan varian dev hanya bertambah `CAMERA`. Belum dicoba di HP.
- Tinjauan (Miku, Owik): 2 temuan Wajib dan T24-1, T24-2, T24-4, T24-5 diperbaiki (tombol "Potret" menunggu kamera siap). T24-3 di task 25.
- Belum selesai: pembacaan nota oleh Gemini (task 25); "Membaca nota..." sementara hanya tampil selama foto diolah.

### [2026-12-30] Task 23 — Klien Gemini dan "Tes API key" (Mbot)
- Dikerjakan: `testApiKey` dengan batas 30 detik dan peta error; tombol "Tes API key" ("Mengetes...", pesan per penyebab, "Coba lagi" / "Periksa API key"); T22-3: kutip dan `=` ditolak, tempelan ke key tersembunyi mengganti key lama.
- File diubah: src/services/gemini.ts, src/lib/, src/features/pengaturan/, src/constants/texts.ts, __tests__/, docs/API.md, docs/PROGRESS.md
- Keputusan: tes memakai isi isian; key yang diterima langsung disimpan (mohon dicek Bos). Test "semua ASCII tampak" tidak lagi memuat tanda kutip karena aturannya diperketat.
- Hasil uji: `bash scripts/cek.sh` hijau, 808 test lulus, `fetch` tiruan. Belum dicoba dengan Gemini asli atau di HP.
- Belum selesai: tombol "Isi di Pengaturan" dan "Catat manual" dipakai scan (task 25).

### [2026-12-30] Task 22 — API key Gemini di Pengaturan (Mbot)
- Dikerjakan: kelompok "Scan dan chatbot" di Pengaturan: isian tersembunyi, tombol lihat, "Simpan"; `getApiKey`/`setApiKey` di SecureStore; hapus data memakai nama entri yang sama.
- File diubah: src/services/, src/lib/validate-api-key.ts, src/features/pengaturan/, src/components/text-field.tsx, src/app/(tabs)/pengaturan.tsx, src/constants/texts.ts, __tests__/, docs/API.md, docs/PROGRESS.md
- Keputusan: isian kosong ditolak ("API key belum diisi") dan key lama tetap; hanya spasi dan baris baru yang dibuang, selain ASCII tampak ditolak; key tersembunyi lagi saat pindah menu atau terkunci.
- Tinjauan (Miku, Owik): `readSecure`/`writeSecure` dipindah ke src/services/secure-store.ts; T22-1 dan T22-2 diperbaiki; API.md bagian 3 diperbarui.
- Belum selesai: "Tes API key" (task 23); belum dicek di HP.

### [2026-12-30] Fase 3 — Kunci keamanan (task 17-20, task 21 sebagian)
- Dikerjakan: PIN 6 digit, layar kunci (terkunci setelah 1 menit ditinggal), sidik jari/wajah kelas kuat, ganti PIN, lupa PIN dan hapus data; temuan Miku, Owik, dan Memeng diperbaiki.
- Hasil uji: `bash scripts/cek.sh` hijau, 730 test lulus. Belum diuji di HP.
- Risiko diterima/tersisa: P3-1 (HP tidur lalu jam dimundurkan) belum diperbaiki karena butuh kode native; di Android 9/10 pemulihan PIN hilang juga menerima biometrik lemah.
- Belum: uji HP (task 21), folder foto belum ikut terhapus (fitur foto belum ada, fase 4), task 70 (refaktor).

<!-- Entri terbaru di atas. Format:
### [2026-12-29] Task 11 (sebagian) — Persiapan APK harian (Kiki)
- Dikerjakan: tiga izin diblokir di varian production (S-01); `npm run apk` membangun, menandatangani, dan memeriksa APK (S-02); langkah keystore, pemasangan, dan rollback di DEPLOY.md.
- File diubah: app.config.ts, package.json, tools/, __tests__/, docs/DEPLOY.md, docs/PROJECT.md
- Keputusan: script build diletakkan di `tools/`; S-03 menunggu keputusan Bos.
- Hasil uji: `bash scripts/cek.sh` hijau (376 test); prebuild production dan manifest release gabungan hanya meminta INTERNET, VIBRATE, dan izin internal aplikasi.
- Belum selesai: keystore (Bos), APK bertanda tangan, pemasangan di HP, uji rollback. Jalur tanda tangan di script belum pernah dijalankan.

### [tanggal] Task <nomor> — <nama> (<agent>)
- Dikerjakan:
- File diubah:
- Keputusan:
- Hasil uji:
- Belum selesai:
- PR:
-->
### [2026-12-29] Fase 2 — task 12-16 dan 64 (Mbot)
- Dikerjakan: hitungan periode dan total (12); kartu total (13); sapaan dan nama panggilan (14); donat dan rincian (15); data uji khusus dev dan penggabungan baca ulang (16, 64); perbaikan usapan periode.
- File diubah: src/, __tests__/, docs/
- Keputusan: tidak ada migrasi dan tidak ada paket baru; gradasi kartu memakai react-native-svg (menunggu persetujuan).
- Hasil uji: `bash scripts/cek.sh` hijau, 550 test lulus. Beranda tampil di HP.
- Belum selesai: ukur 10.000 transaksi di HP; task 68-69 ditunda.
### [2026-12-29] Fase 1 — task 52, 54, 57-59, 6-10, 62, 11 (Mbot, Kiki)
- Dikerjakan: aturan lint lapisan (52); rapikan komponen (54, 58); test service (57); id transaksi dan kategori tidak dipakai ulang (59 dan temuan QA); form tambah (6); daftar (7); detail, ubah, hapus (8); kelola kategori (9); temuan QA isian dan daftar (62); test kasus tidak normal (10); persiapan APK harian dan penutupan salinan data (11).
- File diubah: src/, drizzle/ (migrasi 0001-0003), __tests__/, tools/, plugins/, app.config.ts, package.json, docs/
- Keputusan: lihat "Keputusan penting" di docs/PROJECT.md.
- Hasil uji: `bash scripts/cek.sh` hijau, 404 test lulus. Belum dicoba di HP.
- Belum selesai: task 60, cek HP task 62, APK bertanda tangan (task 11), task 61 dan 63-67.

### [2026-12-29] Task 11 — Perbaikan temuan tinjauan (Kiki)
- Dikerjakan: batas keluaran alat jadi konstanta; `android/` production dihapus di akhir `npm run apk` (Q1); sisa `dist/belum-diperiksa.apk` dihapus di awal (Q2); stdout/stderr bukan terminal ditolak (Q3); test perilaku script (Q4); perintah DEPLOY.md (Q6, Q7).
- File diubah: tools/build-apk.js, __tests__/tools/build-apk.test.ts, docs/DEPLOY.md, docs/PROGRESS.md
- Keputusan: `android/` dihapus, bukan hanya diperingatkan.
- Hasil uji: `bash scripts/cek.sh` hijau.
- Belum selesai: Q5 dan Q8 ditunda; script belum pernah dijalankan dengan build dan apksigner asli.

### [2026-12-29] Task 11 (sebagian) — Menutup salinan data saat pindah HP, S-03 (Kiki)
- Dikerjakan: config plugin `dataExtractionRules` (cadangan awan dan transfer antar-HP, semua domain); pemeriksaan atribut di `npm run apk`.
- File diubah: plugins/, app.config.ts, tools/apk-checks.js, __tests__/, docs/
- Keputusan: data tidak ikut pindah HP; di HP baru dipulihkan dari Drive, fase 6 (Bos).
- Hasil uji: `bash scripts/cek.sh` hijau (386 test); prebuild production dan resource release diverifikasi tanpa keystore.
- Belum selesai: APK bertanda tangan, pemasangan, uji pindah data di HP.

### [2026-12-28] Task 53 — Mode terang dan tampilan menu (Mbot)
- Dikerjakan: aplikasi selalu mode terang; lebar menu mengikuti label; gerak tekan 100 ms dan garis fokus tombol; "Scan nota" berubah warna saat ditekan.
- File diubah: app.config.ts, package.json, package-lock.json, src/components/, src/constants/layout.ts, tailwind.config.js, __tests__/, docs/
- Keputusan: `expo-system-ui` ditambahkan; "Scan nota" ditekan memakai `primary-pressed` dan teks putih (DESIGN tidak menyebut warna tombol kedua).
- Hasil uji: `bash scripts/cek.sh` hijau (149 test, dua kali); build `assembleDebug` berhasil; di HP: tetap terang saat mode gelap, label utuh pada huruf 1,3, warna tekan "Scan nota" tampil.
- Belum diverifikasi di HP: lebar 360 dp, garis fokus, "Kurangi animasi". Satu test button sempat gagal sekali saat komputer sibuk (QA S1).
- Tinjauan (Miku, Owik): tidak ada temuan Wajib; latar gelap sheet menjadi task 58.

### [2026-12-28] Task 5 — Service transaksi (Mbot)
- Dikerjakan: tambah, ubah, hapus, daftar, dan detail transaksi; aturan kategori dan biaya.
- File diubah: src/services/transactions.ts, src/lib/range.ts, __tests__/services/, better-sqlite3-env.d.ts, docs/
- Keputusan: kategori salah jenis atau tak ada ditolak `UNKNOWN` (field `categoryId`); ubah mengganti seluruh isi; hapus id yang tak ada bukan error.
- Hasil uji: `bash scripts/cek.sh` hijau (139 test).
- Tinjauan (Miku, Owik): temuan Wajib (nama fungsi test) diperbaiki; saran menjadi task 57 dan catatan task 7, 8, 26.

### [2026-12-28] Task 56 — Rapikan lapisan database (Mbot)
- Dikerjakan: satu daftar untuk jenis transaksi, sumber, dan kategori; database dibuka saat pertama dipakai (`getDatabase()`), sehingga gagal buka menampilkan "Coba lagi"; test tambahan.
- File diubah: src/db/, src/lib/category-types.ts, src/constants/default-categories.ts, src/features/database/, __tests__/, docs/
- Keputusan: tanpa `CHECK` di database, validasi di aplikasi (Bos); koneksi disimpan sekali di variabel modul privat (Miku menyetujui).
- Hasil uji: `bash scripts/cek.sh` hijau (125 test); `drizzle-kit generate` tanpa perubahan skema; di HP varian dev terbuka ke Beranda. Gagal buka database hanya diuji di Jest.
- Tinjauan (Miku, Owik): tidak ada temuan Wajib; saran disalin ke task 5, 9, dan 38.

### [2026-12-28] Task 55 — Rapikan fungsi uang dan validasi (Mbot)
- Dikerjakan: tipe transaksi dipindah ke src/lib/transaction-types.ts; validasi menolak jenis/sumber tak dikenal dan teks bukan string tanpa melempar TypeError; nominal kosong menjadi AMOUNT_REQUIRED.
- File diubah: src/lib/, src/constants/default-categories.ts, __tests__/lib/validate-transaction.test.ts, docs/
- Keputusan: `store`/`note` `null` dianggap kosong; jenis dan sumber diperiksa paling akhir.
- Hasil uji: `bash scripts/cek.sh` hijau (115 test).
- Tinjauan (Miku, Owik): tidak ada temuan Wajib; Saran dicatat di catatan task 55 dan docs/QA.md.

### [2026-12-27] Task 4 — Database, migrasi, kategori bawaan (Mbot)
- Dikerjakan: tabel categories, transactions, settings; migrasi saat aplikasi mulai; layar gagal dengan "Coba lagi"; kategori bawaan (7 pengeluaran, 3 pemasukan).
- File diubah: src/db/, drizzle/, drizzle.config.ts, src/features/database/, src/components/error-state.tsx, src/constants/, src/lib/category-name.ts, src/app/_layout.tsx, babel.config.js, metro.config.js, tsconfig.json, better-sqlite3-env.d.ts, package.json, package-lock.json, __tests__/, docs/
- Keputusan: kategori bawaan diisi hanya saat tabel kosong; foreign key dimatikan selama migrasi lalu dinyalakan lagi; teks layar gagal meminjam L-04.
- Hasil uji: `bash scripts/cek.sh` hijau (94 test); di HP varian dev terbuka ke Beranda, juga setelah ditutup penuh, dan kefintrack.db terbentuk.
- Belum diverifikasi: isi tabel di HP tidak diperiksa langsung; layar gagal hanya diuji di Jest.
- Tinjauan (Miku, Owik): Wajib (useCallback) dan QA S1 (urutan foreign key) diperbaiki lalu ditinjau ulang; sisanya menjadi task 56.

### [2026-12-27] Task 3 — Format uang dan validasi transaksi (Mbot)
- Dikerjakan: `formatRupiah`, `formatSignedRupiah`, `validateTransaction`, `AppError`, `toErrorCode`.
- File diubah: src/lib/, __tests__/lib/, docs/TASK.md, docs/PROGRESS.md, docs/QA.md
- Keputusan: hanya error pertama yang dikembalikan (nominal, biaya, tanggal, teks); kasus tanpa kode di API.md memakai `UNKNOWN`; panjang teks diukur setelah spasi tepi dipangkas.
- Hasil uji: `bash scripts/cek.sh` hijau (80 test).
- Tinjauan (Miku, Owik): tidak ada temuan Wajib; Saran menjadi task 55.
- Belum selesai: teks pesan error dan penolakan simpan baru teruji di task 5 dan 6.

### [2026-12-27] Task 2 — Token desain, font, dan menu bawah (Mbot)
- Dikerjakan: NativeWind 4 dengan token DESIGN 2, font Plus Jakarta Sans dibundel, empat layar menu (judul saja), menu bawah dengan tombol + dan sheet "Scan nota" / "Ketik" (belum berfungsi), ikon status bar gelap.
- File diubah: src/app/, src/components/, src/features/, src/constants/, src/global.css, assets/fonts/, tailwind.config.js, babel.config.js, metro.config.js, nativewind-env.d.ts, app.config.ts, tsconfig.json, package.json, package-lock.json, __tests__/, docs/TASK.md, docs/PROGRESS.md
- Keputusan: warna dan ukuran huruf mengganti bawaan Tailwind; 1rem = 16; ikon Phosphor diimpor per ikon; ikon menu House, ListBullets, ChatCircle, GearSix (DESIGN tidak menyebutnya).
- Hasil uji: `bash scripts/cek.sh` hijau (37 test); `expo-doctor` 21/21; build `assembleDebug` berhasil; di HP: empat menu, sheet, dan tutup lewat kembali, ketuk luar, serta usap ke bawah berjalan.
- Belum diverifikasi di HP: menu tersembunyi saat keyboard terbuka (belum ada isian), huruf diperbesar, "Kurangi animasi", mode gelap HP, layar selebar 360 dp.
- Belum selesai: latar gelap sheet memakai `text` 40% (DESIGN tidak punya token); gerak tekan 100 ms dan garis fokus tombol belum dibuat.
- Tinjauan (Miku, Owik): temuan Wajib diperbaiki (docblock tipe, dua nama fungsi test, `snapBack` mengikuti "Kurangi animasi", test usap dan tombol kembali). Perbaikan ini belum dicek ulang di HP. Saran menjadi task 53 dan 54.
- PR: https://github.com/dauzkepow/kefintrack/pull/7

### [2026-12-27] Task 1 — Development build pertama di HP (Kiki)
- Dikerjakan: applicationId dan nama per varian (`APP_VARIANT`), `allowBackup: false`, `expo-dev-client`, `npm run android` menjadi `expo run:android`; build dan pasang ke HP.
- File diubah: app.config.ts, package.json, package-lock.json, __tests__/app-config.test.ts, docs/DEPLOY.md, docs/PROJECT.md, docs/TASK.md, docs/PROGRESS.md
- Keputusan: hanya `APP_VARIANT=production` yang memakai identitas aplikasi harian; nilai lain jatuh ke varian uji.
- Hasil uji: `bash scripts/cek.sh` hijau (11 test); `expo-doctor` 21/21; `BUILD SUCCESSFUL in 21m 44s`; `id.kefintrack.app.dev` terpasang dan terbuka di HP; hot reload dicek dengan mengubah teks (lalu dikembalikan).
- Perbaikan QA: Q1, Q2, Q5, Q6 di DEPLOY.md; Q3 skema tautan per varian (`kefintrack` / `kefintrack-dev`, `exp+kefintrack` hanya di varian uji) + 2 test, build ulang dan pasang (`BUILD SUCCESSFUL in 4m 46s`); Q4 dan Q7 masuk langkah task 11.
- Belum selesai: ikon bilah status putih di latar terang (dirapikan bersama tema di task 2); ikon aplikasi masih bawaan; langkah rollback di DEPLOY.md belum diuji; izin berlebih (Q4) dan transfer antar-HP (Q7) menunggu task 11.
- PR: https://github.com/dauzkepow/kefintrack/pull/6

### [2026-12-27] Task 0 — Kerangka Expo, linter, formatter (Mbot)
- Dikerjakan: kerangka Expo SDK 57 (hanya Android) dengan satu layar berisi nama aplikasi; contoh bawaan template dibuang; ESLint + Prettier + aturan lapisan; Jest + satu test.
- File diubah: package.json, package-lock.json, app.config.ts, tsconfig.json, eslint.config.js, .prettierrc, .prettierignore, .gitignore, src/app/, src/constants/app.ts, __tests__/app/index.test.tsx, docs/TASK.md, docs/PROGRESS.md
- Keputusan: `test-renderer` ~1.2.0 (wajib untuk @testing-library/react-native 14; versi 1.3 butuh React 19.3). Ikon dan splash bawaan Expo tidak disalin, menunggu logo.
- Hasil uji: `bash scripts/cek.sh` hijau (1 test lulus); `npm ci`, `expo-doctor` 21/21, dan `expo export --platform android` berhasil di Node 26.13.1. Belum dicoba di HP.
- Bukti lint: file percobaan (lalu dihapus) ditolak untuk `@/services` di src/components/, `fetch` di src/app/ dan src/lib/, `drizzle-orm`, `../`, `react` di services, `any`, `console.log`, dan warna hex; src/constants/colors.js lolos.
- Tinjauan standar (Miku): 3 temuan Wajib diperbaiki (`drizzle-orm/expo-sqlite` di components/; layar dan features hanya boleh `useLiveQuery`; subpath `expo-sqlite/` dilarang); dibuktikan ditolak dengan file percobaan yang lalu dihapus. Saran dicatat sebagai task 52.
- Belum selesai: `npm audit` 11 kerentanan (8 high, 3 moderate) dari paket bawaan Expo/Jest; perbaikannya memaksa ganti SDK, jadi tidak dijalankan.
- PR: https://github.com/dauzkepow/kefintrack/pull/5

### [2026-12-26] Tahap 4 — Standar koding (Miku)
- Dikerjakan: menulis standar koding; melengkapi task 0 dengan paket lint/format, script, dan aturan yang dikunci mesin.
- File diubah: docs/CODING-STANDARD.md, docs/TASK.md, docs/PROGRESS.md, docs/PROJECT.md
- Keputusan: lihat "Keputusan penting" di docs/PROJECT.md.
- Hasil uji: dokumen saja; konfigurasi lint belum pernah dijalankan (dibuktikan di task 0).
- Tambahan atas izin Bos: scripts/cek.sh mendeteksi API key Gemini; diuji dengan 3 key palsu, semuanya tertangkap.
- Belum selesai: task 0.
- PR: https://github.com/dauzkepow/kefintrack/pull/4

### [2026-12-23] Tahap 3 — Arsitektur (Mika)
- Dikerjakan: stack, struktur, skema, kontrak internal, task 0-51 dalam 8 fase; nama panggilan "Bayu" yang bisa diganti ditambahkan ke PRD dan DESIGN.
- File diubah: docs/ARCHITECTURE.md, docs/API.md, docs/TASK.md, docs/PROJECT.md, docs/PRD.md, docs/DESIGN.md, docs/PROGRESS.md
- Keputusan: lihat "Keputusan penting" di docs/PROJECT.md.
- Hasil uji: dokumen saja, belum ada kode; versi paket dicek di npm dan web, build belum dicoba (ARCHITECTURE bagian 11).
- Belum selesai: Bos pasang JDK 17 dan siapkan HP (TASK "Persiapan Bos"); screenshot notifikasi Livin' sebelum fase 5.
- PR: https://github.com/dauzkepow/kefintrack/pull/3

### [2026-12-23] Tahap 2 — Desain (Mity)
- Dikerjakan: menulis arah visual, token warna dan huruf, 17 layar, teks antarmuka, konsep logo dan avatar.
- File diubah: docs/DESIGN.md, docs/PROJECT.md, docs/PROGRESS.md
- Keputusan: lihat "Keputusan penting" di docs/PROJECT.md.
- Hasil uji: dokumen saja; kontras warna dihitung dengan skrip (teks lolos WCAG AA). Belum dicoba di HP.
- Belum selesai: Bos cek asumsi D-1 sampai D-6 (DESIGN bagian 0) dan memberi nama panggilan untuk sapaan.
- PR: https://github.com/dauzkepow/kefintrack/pull/2

### [2026-12-23] Tahap 1 — PRD (Loly)
- Dikerjakan: menulis PRD (fitur F-01 sampai F-08) dan mengisi profil proyek.
- File diubah: docs/PRD.md, docs/PROJECT.md, docs/PROGRESS.md
- Keputusan: lihat "Keputusan penting" di docs/PROJECT.md.
- Hasil uji: dokumen saja; `cek.sh` aman (pemindai rahasia), belum ada kode untuk diuji.
- Belum selesai: Bos cek asumsi B-1 sampai B-17 (PRD bagian 9b); kirim screenshot notifikasi Livin' asli sebelum F-05.
- PR: https://github.com/dauzkepow/kefintrack/pull/1

## Perbaikan temuan tinjauan fase 3 (Mbot)

- Dikerjakan: F3-01/P2-1, F3-02, F3-03, F3-04/P3-2, P3-3 sampai P3-7, 3 temuan Wajib Miku, pembaruan API, ARCHITECTURE, DESIGN.
- Tidak diubah: F3-05 (tahanan tetap 30 detik, keputusan Bos).
- Risiko tersisa: P3-1. HP tidur membuat jam monoton berhenti; bila jam HP lalu dimundurkan hingga selisihnya di bawah 1 menit, aplikasi tidak terkunci. Perbaikan andal butuh `SystemClock.elapsedRealtime` lewat kode native.
- Belum: uji di HP (perlu build ulang Kefintrack Dev), task 21.
