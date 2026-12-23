# 2. Memulai proyek baru

Contoh nama proyek: `toko-online`. Ganti sesuai proyek Anda.

## Langkah

1. Salin template (jangan menyentuh template aslinya):
   ```
   cp -r ~/template/kantor-ai ~/proyek/toko-online
   cd ~/proyek/toko-online
   ```
2. Buat repo GitHub baru dan hubungkan sekaligus:
   ```
   bash scripts/mulai-repo.sh toko-online
   ```
   Skrip ini: membuat repo git dengan branch `main`, membuat repo **private** di GitHub, mengunggah, dan mengaktifkan hook yang memblokir commit/push langsung ke `main`.
3. Buka folder itu di VS Code (**File → Open Folder**). Pilih folder yang langsung berisi `CLAUDE.md`.
4. Buka panel Claude Code dan ketik ide Anda sejelas mungkin:
   ```
   mulai: aplikasi kasir untuk warung. Pengguna: pemilik dan kasir.
   Fitur utama: transaksi, stok, laporan harian.
   Tipe: fullstack, Laravel + React.
   ```
   Tipe boleh `web`, `mobile`, atau `fullstack`.

## Apa yang terjadi sesudahnya

Loly (PRD) mengajukan minimal 15 pertanyaan bernomor yang disesuaikan dengan ide Anda, sering disertai pilihan jawaban. Jawab per nomor selengkap mungkin: PRD yang presisi mencegah revisi dan bug di tahap berikutnya. Setelah itu ia menulis `docs/PRD.md`, membuat branch `dokumen/prd`, dan membuka **Pull Request**. Setelah itu Claude berhenti dan menunggu.

Anda baca PRD di GitHub (atau di VS Code), lalu:
- cocok → merge (lihat `04-merge-aman.md`), lalu ketik `sudah merge`
- kurang → ketik `revisi: <catatan>`

Setelah PRD di-merge, Mity (desain) akan menanyakan rasa aplikasi dan **meminta referensi desain** (link atau screenshot aplikasi yang Anda sukai, misalnya dari Dribbble, Mobbin, atau aplikasi pesaing). Siapkan 2-5 referensi agar hasilnya tidak terlihat generik.

## Urutan tahap

PRD → Desain → Arsitektur (isi `docs/TASK.md`) → Standar koding (Miku menulis `docs/CODING-STANDARD.md`, lalu task setup linter) → per fase: Backend → Frontend → tinjauan standar Miku → QA → Security → Deploy dan monitoring. Dokumentasi dipanggil setiap selesai satu tahap atau fitur.

## Jika repo sudah ada di GitHub

Jangan jalankan `mulai-repo.sh`. Sebagai gantinya: `git init -b main`, `git remote add origin <url>`, `git config core.hooksPath .githooks`, commit pertama, lalu push dengan `git push -u origin main --no-verify` (hanya untuk push pertama ini).

## Proteksi branch di GitHub

Skrip mencoba mengaktifkannya otomatis. Bila gagal (umum pada repo private akun gratis), pengaman lain tetap aktif. Anda bisa mengeceknya di **Settings → Branches** pada repo.
