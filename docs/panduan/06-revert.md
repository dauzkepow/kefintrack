# 6. Revert: kembali ke kondisi sebelum error

Pilih tingkat sesuai **seberapa jauh** perubahan itu sudah berjalan. Mulai dari tingkat 1.

| Tingkat | Kondisi | Tindakan |
|---|---|---|
| 1 | PR belum di-merge | Revisi atau tutup PR |
| 2 | Sudah merge, belum deploy | Revert PR di GitHub |
| 3 | Sudah deploy dan bermasalah | Pulihkan layanan dulu, rapikan `main` kemudian |
| 4 | Revert lewat terminal | Untuk kasus khusus |

## Tingkat 1: PR belum di-merge

- Hanya perlu perbaikan: ketik `revisi: <catatan>`. Commit baru masuk ke PR yang sama.
- Ingin dibuang: ketik `batal`, atau klik **Close pull request** lalu **Delete branch** di GitHub. `main` tidak tersentuh.

## Tingkat 2: Sudah merge, belum deploy

1. Buka PR yang sudah di-merge di GitHub.
2. Klik **Revert**. GitHub membuat PR baru bernama `Revert "..."`.
3. Cek isinya, lalu **Squash and merge**.
4. Sinkronkan lokal: `git switch main && git pull`.
5. Beri tahu Claude: `PR task 3 sudah di-revert, buka kembali task 3`. Task itu harus dibuka lagi di `docs/TASK.md` lewat PR agar catatan tetap jujur.

Ingin memakai perubahan itu lagi nanti? Buka PR revert tadi lalu klik **Revert** lagi. Itu mengembalikan perubahan aslinya.

## Tingkat 3: Sudah deploy dan bermasalah

Prioritasnya **memulihkan layanan**, baru merapikan kode.

1. **Pulihkan versi lama**: deploy ulang tag sebelumnya, misalnya `v0.1.0`, dengan langkah yang sama seperti di `docs/DEPLOY.md`. Layanan kembali normal tanpa menunggu perbaikan kode.
2. **Database**: kode lama belum tentu cocok dengan database baru.
   - Migrasi yang hanya menambah kolom atau tabel: biasanya aman dibiarkan.
   - Migrasi yang mengubah atau menghapus data: rollback atau restore dari backup. Laravel: `php artisan migrate:rollback --step=1`. Atau pulihkan dump: `mysql -u user -p nama_db < backup-YYYYMMDD.sql`.
   - **Rollback database dilakukan sebelum atau bersamaan dengan deploy kode lama, dan hanya bila datanya memang bisa dibuang.** Data baru yang dibuat pengguna sejak deploy bisa hilang. Putuskan dengan sadar.
3. **Rapikan `main`**: lakukan tingkat 2 (revert PR) agar `main` sesuai dengan yang sedang berjalan.
4. Minta perbaikan sebagai task baru. Jangan memperbaiki langsung di server.

Mobile: aplikasi yang sudah di toko tidak bisa ditarik dari perangkat pengguna. Hentikan rollout bertahap, rilis versi perbaikan dengan nomor versi lebih tinggi, dan pastikan backend tetap kompatibel.

## Tingkat 4: Revert lewat terminal

Jalankan di terminal biasa. Selalu lewat branch dan PR, tidak langsung di `main`.

```
git switch main && git pull
git log --oneline -10                    # cari commit hasil merge PR yang salah
git switch -c revert/task-3
git revert <kode-commit>                 # untuk Squash and merge
# git revert -m 1 <kode-commit>          # hanya untuk merge commit biasa
git push -u origin revert/task-3
gh pr create --fill
```

Lalu merge PR itu seperti biasa.

## Jangan lakukan

- `git reset --hard` lalu `git push --force` pada `main`. Itu menulis ulang riwayat dan bisa menghilangkan pekerjaan.
- Mengedit file langsung di server untuk "perbaikan cepat" yang tidak masuk repo.
- Menghapus data produksi tanpa backup.

## Latihan (disarankan)

Pada proyek percobaan, merge satu PR kecil lalu revert, supaya langkahnya sudah dikenal sebelum situasi darurat.
