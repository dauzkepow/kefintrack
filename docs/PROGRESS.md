# Progres

## Status saat ini
Tahap 4 (standar koding) selesai ditulis, menunggu Bos cek dan merge. Berikutnya: task 0 (`task/0-setup-linter`).

## Riwayat
<!-- Entri terbaru di atas. Format:
### [tanggal] Task <nomor> — <nama> (<agent>)
- Dikerjakan:
- File diubah:
- Keputusan:
- Hasil uji:
- Belum selesai:
- PR:
-->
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
