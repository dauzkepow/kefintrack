# Profil Proyek

Diisi saat awal proyek (Loly menanyakan, Mika melengkapi setelah arsitektur disetujui).

- Nama proyek: Kefintrack
- Tipe: mobile
- Repo GitHub: https://github.com/dauzkepow/kefintrack.git
- Bahasa komentar kode: Indonesia

## Stack
- Backend: tidak ada
- Frontend / Mobile: React Native Expo + TypeScript + NativeWind (Android)
- Database: SQLite lokal di HP + Drizzle ORM

## Struktur folder
<!-- contoh: backend/ (Laravel), frontend/ (React), mobile/ (Flutter) -->

## Perintah
- Install:
- Jalankan lokal:
- Test:
- Lint:
- Build:

> `scripts/cek.sh` mendeteksi otomatis Laravel/CI3 (PHP), Node/React, Flutter, dan Go.
> Untuk pemeriksaan tambahan, buat `scripts/cek-khusus.sh`.

## Keputusan penting
<!-- Ingatan jangka panjang proyek. Satu baris per keputusan, terbaru di atas. Jangan menulis nilai rahasia di sini.
Contoh:
- [2026-12-20] Login memakai Supabase Auth (Mika, disetujui Bos)
- [2026-12-20] Semua API key disimpan di .env, contoh nama variabel ada di .env.example
-->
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

## Target deploy
<!-- server / hosting / Play Store / TestFlight, diisi Kiki -->
