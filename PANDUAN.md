# Panduan Kantor AI

Template ini mengubah Claude Code menjadi "kantor" berisi 10 karakter agent. Anda adalah **Bos**: agent bekerja satu langkah, Anda cek, lalu Anda yang merge.

Cocok untuk proyek **web**, **mobile**, maupun **fullstack**.

## Peta panduan (baca berurutan)

| # | File | Isinya |
|---|---|---|
| 1 | docs/panduan/01-persiapan.md | Install alat, sekali saja |
| 2 | docs/panduan/02-proyek-baru.md | Salin template, buat repo GitHub, mulai |
| 3 | docs/panduan/03-alur-kerja.md | Siklus tiap task: branch, kerja, uji, PR |
| 4 | docs/panduan/04-merge-aman.md | Cara merge yang aman |
| 5 | docs/panduan/05-deploy.md | Rilis dan monitoring |
| 6 | docs/panduan/06-revert.md | Kembali ke versi sebelumnya |
| 7 | docs/panduan/07-contekan.md | Semua perintah dalam satu halaman |

## Ringkasan 6 langkah

1. Salin template: `cp -r kantor-ai toko-online && cd toko-online`
2. Buat repo: `bash scripts/mulai-repo.sh toko-online`
3. Buka folder di VS Code, buka panel Claude Code, ketik `mulai: <ide Anda>`
4. Setiap agent selesai, Claude membuat **Pull Request** dan berhenti.
5. Anda cek, lalu **Squash and merge** di GitHub, lalu ketik `sudah merge`.
6. Ulangi sampai selesai. Jika ada masalah, lihat panduan revert.

## Aturan emas

- Satu task = satu branch = satu Pull Request.
- Claude tidak pernah merge dan tidak pernah push ke `main`. Hanya Anda.
- Tidak ada commit tanpa `bash scripts/cek.sh` hijau.
- Kode selalu diberi komentar Bahasa Indonesia.
- Kode mengikuti `docs/CODING-STANDARD.md` dan ditinjau Miku sebelum QA.

## Isi template

```
CLAUDE.md            aturan tim (dibaca Claude otomatis)
.claude/agents/      10 agent berkarakter (termasuk Miku, penjaga standar koding)
.claude/settings.json  pengaman: larangan merge, push ke main, force push
.githooks/           blokir commit/push langsung ke main
.github/             template Pull Request
scripts/             cek.sh, branch-baru.sh, mulai-repo.sh, uji-template.sh
docs/                PROJECT, PRD, DESIGN, CODING-STANDARD, TASK, PROGRESS, dan panduan
```

## Batas yang perlu Anda tahu

- Aturan di `CLAUDE.md` bersifat arahan. Yang benar-benar mengunci adalah `.claude/settings.json`, git hook, dan proteksi branch GitHub. Tetap baca setiap PR sebelum merge.
- Aturan di `settings.json` hanya cocok dengan perintah yang ditulis persis. Bentuk lain (misalnya `git -C . push`) bisa lolos. Karena itu pengaman berlapis dipakai.
- Pemeriksaan otomatis hanya menangkap yang bisa diuji. Test yang buruk tetap meloloskan bug. Cara cek manual di tiap PR tetap penting.

## Perubahan di v3

- Agent baru **Miku** (`.claude/agents/coding-standard.md`), penjaga standar koding.
- Setelah arsitektur, Miku menulis `docs/CODING-STANDARD.md` dan menambahkan task `setup linter dan formatter`.
- Setiap task kode ditinjau Miku (nama, struktur, efisiensi, konvensi) setelah `cek.sh` hijau dan sebelum QA.
- Perintah baru `cek standar`, kolom tinjauan standar di laporan dan template PR.
- `.gitattributes` menjaga skrip dan hook tetap berakhiran LF di Windows.
- `.claude/settings.json` kini juga menolak `--no-verify` dan beberapa bentuk lain push ke `main`.
- `docs/PROJECT.md` punya bagian **Keputusan penting** (ingatan proyek) dan **Batasan** (yang tidak boleh diubah); Claude membacanya di awal setiap sesi bersama PROGRESS dan TASK.
- `docs/TASK.md` kini per **fase**, dan tiap task punya File, Langkah, dan Selesai bila.
- CODING-STANDARD.md kini juga memuat library yang dipakai dan pola validasi.
- `scripts/cek.sh` kini menjalankan PHP_CodeSniffer bila ada `phpcs.xml` (untuk CodeIgniter 3).

## Perubahan di v4

- Nama agent baru: Loly (PRD), Mity (desain), Mika (arsitek), Miku (standar koding), Eky (backend), Mbot (frontend), Owik (QA), Memeng (security), Kiki (DevOps), Mini (dokumentasi).
- **Loly (PRD)** kini menggali kebutuhan dengan **minimal 15 pertanyaan yang disesuaikan dengan konteks proyek Anda** (ditambah putaran lanjutan bila masih ada celah), menulis fitur dengan ID (`F-01`), kriteria penerimaan bernomor, aturan bisnis dengan angka pasti, matriks hak akses, dan checklist anti-kabur sebelum melapor.
- **Mity (desain)** kini wajib meminta referensi desain dan arah rasa ke Anda sebelum mulai, menulis design token dengan nilai pasti dan microcopy asli, serta dilarang memakai pola tampilan generik khas AI ("AI slop").
- Mika menautkan setiap task ke kriteria PRD, Mbot wajib memakai design token, dan Owik menguji per kriteria PRD.
- Baru: `scripts/uji-template.sh` menguji template secara otomatis (63 pemeriksaan: struktur 10 agent, rujukan file, `mulai-repo.sh`, hook, `branch-baru.sh`, dan `cek.sh` untuk kasus lulus, gagal, rahasia, dan `.env`). Jalankan `bash scripts/uji-template.sh` dari folder template setiap kali Anda mengubah template. Uji ini memakai remote lokal dan GitHub tiruan, jadi tidak menyentuh akun GitHub Anda.

## Memperbarui proyek lama (dibuat dari v2 atau v3)

1. Buat branch: `bash scripts/branch-baru.sh dokumen upgrade-v4`.
2. Salin dari template v4 ke proyek: `.claude/agents/` (semua), `CLAUDE.md`, `.claude/settings.json`, `.gitattributes`, `.github/pull_request_template.md`, `scripts/cek.sh`, `docs/panduan/`, dan `PANDUAN.md`. **Jangan** menyalin `docs/PROJECT.md`, `docs/TASK.md`, atau `docs/PROGRESS.md` karena isinya milik proyek.
3. Commit, push, buat PR, merge.
4. Proyek dari v2: ketik ke Claude `jalankan Miku mode A`. Setelah standar di-merge, task kode berikutnya otomatis ditinjau Miku.
