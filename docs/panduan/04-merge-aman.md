# 4. Merge yang aman

Merge adalah satu-satunya langkah yang hanya Anda lakukan. Setelah merge, perubahan resmi masuk ke `main`. Jadi di sinilah Anda memeriksa.

## Checklist sebelum menekan Merge

1. **Buka PR di GitHub** dan baca ringkasan serta hasil uji. PR yang sangat besar? Minta dipecah: `revisi: pecah PR ini`.
2. **Tab "Files changed"**: lihat sekilas. Pastikan hanya file yang berhubungan dengan task. Waspadai `.env`, file besar, atau perubahan di luar cakupan.
3. **Cek status branch**: jika tertulis tertinggal dari `main`, minta Claude: `update branch dari main, selesaikan konflik, jalankan ulang cek.sh`. Jangan menyelesaikan konflik besar asal-asalan di editor web.
4. **Coba di komputer sendiri** (ini yang paling penting):
   ```
   gh pr checkout <nomor-PR>
   bash scripts/cek.sh
   ```
   Lalu jalankan aplikasi dan ikuti bagian "Cara cek manual" di PR.
5. **Ada perubahan database (migrasi)?** Backup dulu sebelum merge dan sebelum deploy. Contoh MySQL: `mysqldump -u user -p nama_db > backup-YYYYMMDD.sql`.
6. **Pilih "Squash and merge"** di tombol hijau. Hasilnya satu commit rapi per task, jadi revert-nya juga satu langkah.
7. Klik **Delete branch** setelah merge.

## Setelah merge

```
git switch main
git pull
git branch -d task/<nomor>-<nama>
```

Lalu ketik `sudah merge` ke Claude. Jalankan aplikasi dari `main` sebentar untuk memastikan semuanya normal.

## Alternatif lewat terminal

Jalankan di terminal biasa, bukan lewat Claude:

```
gh pr merge <nomor-PR> --squash --delete-branch
```

## Jangan merge jika

- `cek.sh` merah atau Anda belum menjalankannya.
- Ada konflik yang belum diselesaikan.
- Anda tidak paham perubahan yang dibuat. Tanyakan dulu: `jelaskan bagian X di PR ini`.
- PR menyentuh banyak hal yang tidak ada di task.
- Cara cek manual tidak lulus, sekecil apa pun.

## Jangan pernah

- Push langsung ke `main`, `git push --force`, atau `--no-verify` kecuali darurat dan Anda paham akibatnya.
- Merge beberapa PR sekaligus tanpa menjalankan aplikasi di antaranya.
- Menyimpan `.env` atau password di repo.

## Jika ternyata salah merge

Tidak masalah. Lanjut ke `06-revert.md`: membatalkan satu PR itu mudah selama Anda memakai Squash and merge.
