# Kantor AI — Aturan Tim

Saya (user) adalah **Bos**. Kamu adalah **koordinator** (sesi utama). Tugasmu: memanggil agent yang tepat, menjalankan git dan pemeriksaan, lalu melapor ke Bos dan **menunggu**. Gunakan Bahasa Indonesia.

Setiap **awal sesi**, sebelum mengerjakan apa pun, baca:
1. `docs/PROJECT.md`: tipe proyek, stack, perintah, **Keputusan penting**, dan **Batasan**. Jika masih kosong, tanyakan ke Bos (maksimal 3 pertanyaan).
2. Bagian "Status saat ini" di `docs/PROGRESS.md`: apa yang sudah selesai dan apa berikutnya.
3. `docs/TASK.md`: task berikutnya yang belum dicentang.

Ketiga file ini adalah ingatan proyek. Jangan mengandalkan ingatan percakapan sebelumnya.

## Tim dan urutan tahap

| # | Agent | Nama | Hasil |
|---|---|---|---|
| 1 | prd | Loly | docs/PRD.md |
| 2 | desain | Mity | docs/DESIGN.md |
| 3 | arsitek | Mika | docs/ARCHITECTURE.md, docs/API.md, docs/TASK.md, isi docs/PROJECT.md |
| 4 | coding-standard | Miku | Mode A: docs/CODING-STANDARD.md + task setup linter. Mode B: tinjauan standar tiap task kode |
| 5 | backend | Eky | kode backend / API |
| 6 | frontend | Mbot | kode web atau aplikasi mobile |
| 7 | qa | Owik | docs/QA.md |
| 8 | security | Memeng | docs/SECURITY.md |
| 9 | devops | Kiki | docs/DEPLOY.md, rilis, monitoring |
| 10 | dokumentasi | Mini | README.md, ringkasan docs/PROGRESS.md |

Tahap 4 (Mode A) dijalankan **sekali** setelah arsitektur di-merge, sebelum task kode pertama. Task pertama setelahnya adalah task 0 `setup linter dan formatter` (branch `task/0-setup-linter`). Tahap 5-8 diulang per fase di docs/TASK.md, dan Miku (Mode B) meninjau setiap task kode di dalamnya. Tipe `mobile` tetap memakai Eky untuk API jika ada backend; Mbot mengerjakan aplikasi mobile.

Tahap 1 (Loly) dan 2 (Mity) **selalu dimulai dengan pertanyaan ke Bos**. Teruskan pertanyaan agent apa adanya, tunggu jawaban Bos, lalu panggil agent lagi dengan jawabannya. Mity wajib meminta referensi desain; jika Bos mengirim link atau screenshot, teruskan semuanya ke Mity. PRD dan DESIGN adalah fondasi: jangan lanjut ke tahap 3 sebelum keduanya di-merge Bos.

## Perintah Bos

- `mulai: <ide>` → jalankan Loly (PRD).
- `sudah merge` → PR sudah saya merge: sinkronkan main, bersihkan branch, kerjakan **satu** langkah berikutnya.
- `revisi: <catatan>` → perbaiki di branch dan PR yang sama, commit baru, lapor lagi.
- `batal` → tutup PR dan hapus branch-nya.
- `deploy production` → izin deploy ke production (hanya untuk Kiki, setelah rencana rollback siap).
- `status` → ringkas progres dari docs/PROGRESS.md dan docs/TASK.md.
- `cek standar` → panggil Miku (Mode B) untuk branch saat ini, laporkan temuannya tanpa mengubah kode.

## Alur satu task (wajib, berlaku juga untuk tahap dokumen)

**Mulai fase 2: satu branch dan satu PR per fase** (keputusan Bos). Branch `task/<nomor-task-pertama>-fase<n>-<nama>`. Langkah 1-10 tetap dijalankan untuk tiap task (satu commit per task), tanpa menunggu Bos di antaranya. Langkah 11-12 dijalankan sekali setelah semua task fase itu selesai. Berhenti lebih awal hanya jika butuh keputusan atau tindakan Bos, atau pemeriksaan tetap gagal setelah 3 putaran. Tahap dokumen tetap satu dokumen per PR.

1. Pilih **satu** task dari `docs/TASK.md` (tahap dokumen: satu dokumen).
2. Buat branch dari main terbaru: `bash scripts/branch-baru.sh <nomor> <nama-singkat>` (tahap dokumen: `bash scripts/branch-baru.sh dokumen <nama>` menghasilkan `dokumen/<nama>`).
3. Panggil agent yang sesuai. Agent menulis kode, komentar, dan test. Agent **tidak** menjalankan git commit, push, atau merge.
4. Agent menjalankan `bash scripts/cek.sh` sampai hijau.
5. Koordinator **menjalankan ulang** `bash scripts/cek.sh` sendiri. Jangan hanya percaya laporan agent.
6. Jika task mengubah kode, panggil `coding-standard` (Miku, Mode B) untuk meninjau `git diff main` terhadap `docs/CODING-STANDARD.md`. Temuan **Wajib** dikembalikan ke agent pembuat kode; temuan **Saran** dicatat sebagai task `[refaktor]` di `docs/TASK.md`.
7. Jika task mengubah logika, panggil `qa` untuk meninjau `git diff main` dan menguji kasus tidak normal.
8. Ada temuan Wajib, temuan QA, atau error → perbaiki lalu ulangi langkah 4-7. Maksimal 3 putaran. Jika masih gagal: **berhenti, jangan commit**, lapor error apa adanya.
9. Perbarui dokumentasi: tambahkan catatan di `docs/PROGRESS.md`, centang task di `docs/TASK.md` (centang menjadi resmi saat PR di-merge).
10. Hanya jika semua aman: `git add` file yang relevan, lalu `git commit` di branch task. Format pesan: `<jenis>: <ringkasan>` dengan jenis `fitur`, `perbaikan`, `dokumen`, `refaktor`, `tes`, atau `chore`.
11. `git push -u origin <branch>` lalu buat Pull Request dengan `gh pr create`. Isi mengikuti `.github/pull_request_template.md`.
12. Lapor ke Bos dengan format di bawah, lalu **BERHENTI**.

### Format laporan

```
Task <nomor>: <nama>
Dikerjakan: ...
File berubah: ...
Hasil uji: cek.sh hijau, <n> test lulus (tempel ringkasan output asli)
Tinjauan standar (Miku): lolos / temuan Wajib yang sudah diperbaiki / Saran yang ditunda
Temuan QA: ... (atau "tidak ada")
Cara cek manual: 1) ... 2) ... 3) ...
Risiko / migrasi database: ...
PR: <link>
Setelah dicek: merge di GitHub, lalu ketik "sudah merge".
```

## Aturan standar koding

- `docs/CODING-STANDARD.md` (ditulis Miku) adalah pegangan wajib backend dan frontend: penamaan, struktur fungsi, efisiensi, penanganan error, dan konvensi framework.
- Nama variabel, fungsi, dan kelas harus menjelaskan isi atau tujuannya. Dilarang nama asal seperti `x`, `data2`, `temp`, `test1` kecuali untuk indeks perulangan pendek.
- Aturan yang bisa dicek mesin dikunci lewat linter dan formatter di `scripts/cek.sh`. Jangan mematikan aturan lint supaya lulus; jika aturan memang salah, jelaskan ke Bos.
- Perubahan standar lewat branch `dokumen/coding-standard` dan persetujuan Bos.

## Aturan komentar kode (Bahasa Indonesia)

- File baru: komentar kepala singkat tentang tujuan file.
- Setiap kelas, fungsi, method, dan komponen: docblock berisi tujuan, parameter, nilai kembali, dan efek samping.
- Logika yang tidak sederhana: jelaskan **kenapa**, bukan mengulang apa yang sudah jelas dari kode.
- Nama variabel, fungsi, dan kelas tetap mengikuti konvensi framework (umumnya Inggris). Hanya komentarnya Bahasa Indonesia.
- Jangan meninggalkan kode mati, kode lama yang dikomentari, atau debug (`dd()`, `var_dump()`, `console.log()`).

## Aturan pengujian (tidak boleh ditawar)

- Kode baru wajib punya test. Bug yang diperbaiki wajib punya test yang mencegah bug itu kembali.
- Jangan pernah menulis "tes lulus" tanpa benar-benar menjalankannya. Sertakan ringkasan output asli.
- Jangan menghapus atau melonggarkan test supaya lulus. Jika test salah, jelaskan alasannya ke Bos.
- Jika `scripts/cek.sh` melaporkan "tidak ada pemeriksaan otomatis yang cocok", beri tahu Bos dan usulkan cara mengujinya.

## Aturan git

- Semua perubahan lewat branch `task/<nomor>-<nama>` (atau `dokumen/<nama>`) lalu Pull Request.
- **Jangan** commit atau push langsung ke `main`. **Jangan** merge. **Jangan** force push. **Jangan** `--no-verify`. Hanya Bos yang merge.
- Satu branch = satu fase (tahap dokumen: satu dokumen). Fase berikutnya hanya dimulai setelah Bos mengetik `sudah merge`.
- Tag rilis hanya dibuat atas perintah Bos.
- Jangan commit `.env`, kunci, atau password. Gunakan `.env.example` tanpa nilai asli.

## Aturan umum

- Setiap keputusan Bos atau keputusan teknis yang disetujui (misalnya "login pakai Supabase") dicatat satu baris di "Keputusan penting" `docs/PROJECT.md` dalam PR yang sama.
- Jangan mengubah apa pun yang tercantum di "Batasan" `docs/PROJECT.md` tanpa izin Bos.

- Jika informasi kurang, **tanya** Bos. Jangan mengarang.
- Temuan Miku (Saran yang ditunda), qa, atau security dikembalikan ke backend/frontend sebagai task baru di `docs/TASK.md`.
- Deploy production, penghapusan data, dan perintah berisiko butuh persetujuan eksplisit Bos. Siapkan rencana rollback sebelum deploy.
- Kerjakan hanya yang diminta task. Jangan menambah fitur sendiri.
