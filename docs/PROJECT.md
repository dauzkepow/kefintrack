# Profil Proyek

Diisi saat awal proyek (Loly menanyakan, Mika melengkapi setelah arsitektur disetujui).

- Nama proyek: Kefintrack
- Tipe: mobile
- Repo GitHub: https://github.com/dauzkepow/kefintrack.git
- Bahasa komentar kode: Indonesia

## Stack
- Backend: tidak ada
- Frontend / Mobile: React Native Expo SDK 57 + TypeScript + NativeWind 4.2 + expo-router (Android)
- Database: SQLite lokal di HP (expo-sqlite) + Drizzle ORM 0.45
- Layanan luar: Gemini `gemini-3.5-flash-lite` (gratis), Google Drive (scope `drive.file`)
- Test: Jest, React Native Testing Library, better-sqlite3
- Detail: `docs/ARCHITECTURE.md`, `docs/API.md`

## Struktur folder
Proyek Node di root repo (supaya `scripts/cek.sh` mendeteksi). Aturan lapisan di ARCHITECTURE bagian 3.
- `src/app/` layar, `src/components/`, `src/features/`, `src/services/`, `src/db/`, `src/lib/`, `src/constants/`
- `__tests__/` test, `drizzle/` migrasi, `modules/livin-listener/` modul Kotlin, `assets/`, `tools/` script build
- `android/` dibuat otomatis, tidak di-commit

## Perintah
Berlaku setelah task 0 dan 1 (belum ada kode).
- Install: `npm install` (menambah paket Expo: `npx expo install <paket>`)
- Jalankan lokal: `npm run android` (pertama kali, atau setelah menambah modul native), selanjutnya `npm start`
- Test: `npm test`
- Lint: `npm run lint`
- Build: `npm run build` (cek tipe TypeScript, dipakai `cek.sh`)
- APK harian: `npm run apk` di PowerShell, membangun, menandatangani, dan memeriksa (perlu keystore Bos; langkah di `docs/DEPLOY.md`)
- Migrasi database: `npx drizzle-kit generate`

> `scripts/cek.sh` mendeteksi otomatis Laravel/CI3 (PHP), Node/React, Flutter, dan Go.
> Untuk pemeriksaan tambahan, buat `scripts/cek-khusus.sh`.

## Keputusan penting
<!-- Ingatan jangka panjang proyek. Satu baris per keputusan, terbaru di atas. Jangan menulis nilai rahasia di sini.
Contoh:
- [2026-12-20] Login memakai Supabase Auth (Mika, disetujui Bos)
- [2026-12-20] Semua API key disimpan di .env, contoh nama variabel ada di .env.example
-->
- [2026-12-30] Paket `expo-camera`, `expo-image-manipulator`, `expo-file-system` untuk scan nota; hanya izin kamera yang ditambah, mikrofon dan barcode scanner dimatikan (task 24, disetujui bila di-merge)
- [2026-12-30] Peringatan "Mungkin sudah tercatat" hanya untuk hasil scan, tidak untuk catat manual; teks gagal "Hapus data" tidak diubah untuk kegagalan hapus foto (Bos)
- [2026-12-30] Tanpa internet, pesan "Scan nota butuh internet" muncul setelah memotret, bukan saat memilih scan; PRD F-04.4 disesuaikan (Bos)
- [2026-12-30] Scan nota: error server Gemini selain yang punya pesan sendiri menampilkan "Gagal. Coba lagi.", bukan "Total tidak terbaca" (Bos)
- [2026-12-30] "Tes API key" menguji isi isian; key yang berhasil langsung disimpan, key yang tidak cocok menampilkan pesan error dan tidak menimpa key lama (Bos)
- [2026-12-30] Data PIN hilang/tidak terbaca: membuat PIN baru wajib lolos biometrik atau kunci layar HP, kecuali HP tidak punya kunci layar (Bos)
- [2026-12-30] Buka kunci biometrik hanya menerima biometrik kelas kuat (Bos)
- [2026-12-30] Tahanan salah PIN tetap 30 detik, tidak bertingkat (Bos)
- [2026-12-29] Data tidak ikut tersalin ke cadangan awan atau saat pindah HP; di HP baru data diambil dari backup Google Drive, fase 6 (Bos)
- [2026-12-28] Paket `@react-native-community/datetimepicker` untuk pemilih tanggal bawaan Android (task 6, disetujui bila di-merge)
- [2026-12-28] Id transaksi yang dihapus tidak dipakai ulang (`AUTOINCREMENT`, task 59) (Bos)
- [2026-12-28] Komentar `eslint-disable` diabaikan (`noInlineConfig`); pengecualian lint hanya lewat `eslint.config.js` (task 52, disetujui bila di-merge)
- [2026-12-28] Sisa fase 1 (task 6-11, 52, 54, 57, 58) dikerjakan langsung dalam satu branch dan PR, satu commit per task, tinjauan Miku dan Owik per kelompok (Bos)
- [2026-12-28] Fase 1 tetap satu task satu PR; mulai fase 2 satu fase dikerjakan dalam satu branch dan PR, CLAUDE.md disesuaikan saat fase 2 dimulai (Bos)
- [2026-12-28] Paket `expo-system-ui` ditambahkan agar aplikasi selalu mode terang di Android (task 53, disetujui bila di-merge)
- [2026-12-28] Data transaksi divalidasi di aplikasi saja, tanpa `CHECK` di database; semua penyimpanan lewat service (Bos)
- [2026-12-27] Paket `babel-plugin-inline-import` ditambahkan karena wajib untuk migrasi Drizzle di Expo (Mbot, disetujui bila di-merge)
- [2026-12-26] Pemindai rahasia scripts/cek.sh mengenali API key Google/Gemini (AIza..., AQ..., AT...); perubahan scripts/ diizinkan Bos untuk hal ini saja (Bos)
- [2026-12-26] Standar di docs/CODING-STANDARD.md: ESLint + Prettier mengunci aturan lapisan; layar dan `features` boleh mengimpor `@/db/client` dan `useLiveQuery` hanya untuk diteruskan ke service (usulan Miku, disetujui bila di-merge)
- [2026-12-23] Sapaan memakai nama "Bayu" dan bisa diganti di Pengaturan (Bos); nama ikut backup, batas 20 karakter (usulan, disetujui bila di-merge)
- [2026-12-23] Expo SDK 57 + NativeWind 4, bukan SDK 58 karena NativeWind 5 masih release candidate (usulan Mika, disetujui bila di-merge)
- [2026-12-23] APK dibangun di komputer sendiri dengan JDK 17; EAS gratis hanya cadangan (usulan Mika)
- [2026-12-23] Varian uji `id.kefintrack.app.dev` terpisah dari aplikasi harian `id.kefintrack.app` agar data tidak hilang; keystore disimpan Bos di luar repo (usulan Mika)
- [2026-12-23] Chatbot: Gemini hanya memahami pertanyaan dan memilih transaksi; angka dan kalimat jawaban dibuat aplikasi (usulan Mika)
- [2026-12-23] Semua biaya transfer atau admin masuk rincian kategori "Biaya admin" (usulan Mika, mohon dicek Bos)
- [2026-12-23] Pembaca notifikasi Livin' ditulis sendiri sebagai modul Kotlin kecil dengan penyaringan di sisi native (usulan Mika)
- [2026-12-23] Arah visual: tenang, rapi, jelas; grafik bulat dan daftar transaksi dari referensi-1, biru, tombol, dan isian lega dari referensi-2; detail di docs/DESIGN.md (Bos)
- [2026-12-23] Beranda menampilkan Pemasukan dan Pengeluaran sama besar; gradasi hanya sedikit di kartu total (Bos)
- [2026-12-23] Menu bawah: Beranda, Transaksi, tombol + (pilihan "Ketik" atau "Scan nota"), Tanya, Pengaturan (Bos)
- [2026-12-23] Sapaan "Selamat pagi" beremoji dan avatar kartun dipertahankan, hanya di kepala Beranda; teks lain tanpa sapaan, bila terpaksa "kamu" (Bos; batas "hanya Beranda" adalah asumsi koordinator untuk dicek)
- [2026-12-23] Mode gelap ditunda; warna dinamai berdasarkan fungsi agar mudah ditambah (Bos)
- [2026-12-23] Tulisan besar, kontras tinggi, tombol utama dekat jempol karena sering dipakai di luar ruangan dan satu tangan (Bos)
- [2026-12-23] Logo: konsep sederhana huruf K biru (Bos)
- [2026-12-23] Stack: React Native Expo + TypeScript + NativeWind, SQLite + Drizzle ORM, tanpa backend atau database eksternal (Bos)
- [2026-12-23] Hanya untuk Bos sendiri, HP Infinix Note 50 Pro (Android 16), dipasang lewat APK tanpa Play Store, biaya Rp0, tanpa tenggat (Bos)
- [2026-12-23] Urutan fitur: catat manual, dashboard, kunci, scan nota, notifikasi Livin', backup Drive, export, chatbot (Bos)
- [2026-12-23] Hanya pemasukan dan pengeluaran, tanpa saldo per rekening dan tanpa anggaran; tarik tunai adalah "pindah uang", bukan pengeluaran (Bos)
- [2026-12-23] Transaksi dari notifikasi Livin' masuk antrean "menunggu dicek" dan harus disetujui; screenshot notifikasi asli wajib ada sebelum fitur dikerjakan (Bos)
- [2026-12-23] Chatbot hanya menjawab dan membuat report Excel/PDF, tidak boleh mencatat, mengubah, atau menghapus; Gemini paket gratis (Bos)
- [2026-12-23] Kunci: PIN 6 digit wajib, sidik jari/wajah opsional, terkunci setelah ditinggal 1 menit (Bos)
- [2026-12-23] API key Gemini yang salah memunculkan pesan error; ada tombol "Tes API key" di Pengaturan (Bos)
- [2026-12-23] Gaya belajar: agent menulis kode, tiap task ada penjelasan singkat dan latihan 5-10 menit (Bos)

## Batasan: jangan diubah tanpa izin Bos
<!-- File, folder, tabel, atau perilaku yang tidak boleh diubah agent. Contoh:
- migrasi yang sudah di-merge (buat migrasi baru, jangan edit yang lama)
- docs/API.md (kontrak API)
- .claude/, .githooks/, scripts/
-->

- `scripts/`, `.claude/`, `.githooks/`
- `docs/PRD.md`, `docs/DESIGN.md`, `docs/API.md`: berubah hanya lewat PR yang disetujui Bos
- Migrasi di `drizzle/` yang sudah di-merge: buat migrasi baru, jangan diedit
- applicationId dan keystore setelah APK harian terpasang (mengubahnya memaksa uninstall, data hilang)
- Keystore, API key, dan token tidak pernah masuk repo
- Biaya Rp0: jangan memakai layanan berbayar

## Target deploy
APK dipasang langsung ke HP Bos, tanpa server dan tanpa Play Store. Cara build: `docs/DEPLOY.md`.
