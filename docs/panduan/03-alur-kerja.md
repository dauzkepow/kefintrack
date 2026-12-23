# 3. Alur kerja satu task

Siklus yang sama dipakai untuk **setiap** task, baik dokumen (PRD, desain) maupun kode.

```
Anda: "sudah merge" / "mulai: ..."
   │
   ▼
Claude: buat branch task/<nomor>-<nama> dari main terbaru
   ▼
Agent: menulis kode + komentar Indonesia + test
   ▼
Agent dan Claude: bash scripts/cek.sh  ──gagal──► perbaiki (maks 3 putaran, lalu berhenti dan lapor)
   │ hijau
   ▼
Miku (standar koding) meninjau nama, struktur, efisiensi, konvensi
   │ ──temuan Wajib──► kembali ke agent pembuat kode (masuk hitungan 3 putaran)
   │ lolos
   ▼
Owik (QA) meninjau perubahan, mencari celah
   │ aman
   ▼
Dokumentasi: PROGRESS.md dan TASK.md diperbarui
   ▼
Claude: git commit di branch, git push, buka Pull Request
   ▼
Claude: lapor ke Anda, lalu BERHENTI
   │
   ▼
Anda: cek PR → merge sendiri (panduan 04) → ketik "sudah merge"
```

Branch dibuat di **awal** task, bukan setelah selesai. Karena itu `main` selalu bersih.

## Apa yang Anda terima di setiap laporan

```
Task 3: API login
Dikerjakan: ...
File berubah: ...
Hasil uji: cek.sh hijau, 12 test lulus
Tinjauan standar (Miku): lolos, 2 saran dicatat sebagai task refaktor
Temuan QA: tidak ada
Cara cek manual: 1) ... 2) ... 3) ...
Risiko / migrasi database: ...
PR: https://github.com/.../pull/3
```

## Perintah Anda

| Ketik | Artinya |
|---|---|
| `sudah merge` | PR sudah saya merge. Sinkronkan main, kerjakan satu langkah berikutnya |
| `revisi: <catatan>` | Perbaiki di branch yang sama. PR otomatis ikut ter-update |
| `batal` | Tutup PR dan hapus branch-nya |
| `status` | Ringkasan progres |

## Yang dilakukan "pagar pengaman"

- Claude **minta izin** setiap kali akan `git push`. Baca sebentar, setujui jika wajar.
- Claude **tidak bisa** menjalankan `git merge`, `gh pr merge`, push ke `main`, force push, atau membaca `.env`.
- Hook git menolak commit dan push langsung ke `main` dari terminal siapa pun, termasuk Anda (darurat: `--no-verify`).

## Tahap dokumen

PRD, desain, arsitektur, standar koding, QA, security, dan deploy juga lewat branch dan PR (`dokumen/<nama>`). Untuk tahap ini `cek.sh` hanya memindai rahasia, jadi tidak ada test kode. Bacalah isinya dengan teliti karena kesalahan di dokumen akan terbawa ke kode.

## Jika agent gagal atau berputar-putar

- Claude berhenti setelah 3 putaran perbaikan dan melaporkan error aslinya. Itu bukan kegagalan: putuskan apakah task dipecah, diubah, atau dibatalkan.
- Task terlalu besar? Minta Mika: `pecah task 5 menjadi task yang lebih kecil`.
- Hasil menyimpang dari PRD? Ketik `revisi:` dan sebut bagian PRD yang dilanggar.

## Kebiasaan yang disarankan

- Satu sesi Claude untuk satu task. Setelah `sudah merge`, boleh buka sesi baru agar konteks tetap ringan dan hemat token. `CLAUDE.md` dan `docs/` sudah cukup sebagai ingatan.
- PR kecil (kira-kira di bawah 300 baris) jauh lebih mudah Anda baca.
