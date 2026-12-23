# 1. Persiapan (sekali saja)

Lakukan sekali di komputer Anda. Setelah itu semua proyek baru memakai template yang sama.

## Yang perlu dipasang

| Alat | Untuk apa | Cek |
|---|---|---|
| Git | menyimpan riwayat dan branch | `git --version` |
| GitHub CLI (`gh`) | membuat repo dan Pull Request | `gh --version` |
| VS Code + extension **Claude Code** | tempat bekerja dengan agent | buka VS Code |
| Bash | menjalankan skrip di folder `scripts/` | Windows: pakai **Git Bash** (ikut terpasang bersama Git) |
| Runtime proyek | PHP + Composer, Node.js, atau Flutter sesuai proyek | `php -v`, `node -v`, `flutter --version` |

Akun yang dibutuhkan: akun **GitHub** dan akun **Claude** dengan paket yang mendukung Claude Code (atau API key).

## Langkah

1. Atur identitas git (nama dan email dipakai di setiap commit):
   ```
   git config --global user.name  "Nama Anda"
   git config --global user.email "email@anda.com"
   ```
2. Login GitHub dari terminal:
   ```
   gh auth login
   ```
   Pilih GitHub.com, HTTPS, lalu ikuti login lewat browser. Cek dengan `gh auth status`.
3. Login Claude di extension Claude Code (VS Code), ikuti petunjuk di panel.
4. Simpan **template bersih**: ekstrak `kantor-ai`, taruh di tempat tetap (misalnya `~/template/kantor-ai`). **Jangan dipakai langsung untuk proyek.** Selalu salin dulu.
5. Uji template sekali: `cd ~/template/kantor-ai && bash scripts/uji-template.sh`. Hasil akhirnya harus `0 gagal`.

## Selesai bila

- `gh auth status` menampilkan "Logged in".
- `git config user.name` menampilkan nama Anda.
- Panel Claude Code terbuka di VS Code tanpa meminta login lagi.

Lanjut ke `02-proyek-baru.md`.
