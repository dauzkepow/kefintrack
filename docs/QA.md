# Temuan QA

## Task 1 — Development build (2026-12-27, Owik)

### Yang dijalankan

- `bash scripts/cek.sh`: `Test Suites: 2 passed`, `Tests: 9 passed, 9 total`, `HASIL: SEMUA AMAN (4 pemeriksaan, 0 peringatan)`.
- `npx expo config --json` untuk `APP_VARIANT` = kosong, `production`, `production ` (spasi), `PRODUCTION`, `produksi`, `prod`: hanya `production` yang menghasilkan `id.kefintrack.app`; lainnya `.dev`. `allowBackup=false` dan `portrait` di semua hasil.
- Manifest hasil build debug di `android/`, serta `pm list` dan `dumpsys package id.kefintrack.app.dev` di HP (hanya baca).
- Tidak dijalankan: build ulang, prebuild, build release, buka aplikasi, putar layar, hot reload, rollback.

### Kriteria

| Kriteria | Hasil |
|---|---|
| F-01.11 (catat, ubah, hapus tanpa internet) | Belum bisa diuji: fitur catat belum ada |
| applicationId dan nama per varian | Lulus (config; HP hanya berisi `id.kefintrack.app.dev`) |
| `allowBackup: false` | Lulus (manifest gabungan; flag HP tanpa `ALLOW_BACKUP`) |
| Hanya potret | Lulus di konfigurasi dan manifest; rotasi di HP tidak diuji |
| `expo-dev-client`, `npm run android`, terpasang di HP | Terpasang: lulus. Perintah build tidak dijalankan ulang |
| Teks berubah langsung di HP | Tidak diverifikasi QA |

Tidak ada layar baru, jadi DESIGN.md tidak relevan. Komentar pada fungsi baru ada; tidak ada kode debug.

### Temuan

Tidak ada temuan kritis.

**Q1 (sedang): `APP_VARIANT` diabaikan bila folder `android/` sudah ada**
- Ulangi: dengan `android/` varian dev (keadaan sekarang), set `APP_VARIANT=production`, jalankan `npm run android`. Sebaliknya juga: folder hasil prebuild production, variabel dikosongkan.
- Diharapkan: varian mengikuti `APP_VARIANT`.
- Terjadi (dari kode Expo CLI `ensureNativeProject.js`, tidak dijalankan): prebuild hanya jalan bila `android/` belum ada, sehingga identitas lama dipakai. Arah sebaliknya memasang build debug ke `id.kefintrack.app`; bila aplikasi harian bertanda tangan lain, pemasangan gagal dan ada godaan uninstall (data hilang).
- Dokumen: tabel di DEPLOY.md menyebut `npm run android` cukup setelah mengubah `app.config.ts`, bertentangan dengan paragraf di bawahnya yang mewajibkan `prebuild --clean`.

**Q2 (sedang): langkah rollback di DEPLOY.md tidak akan bekerja**
- Ulangi: kembali ke `main`, `npm ci`, `npm run android`.
- Diharapkan: build versi `main` terpasang.
- Terjadi (dari isi `package.json` di main): skripnya `expo start --android`, bukan build. Folder `android/` lama (tidak dilacak git) juga tetap tertinggal.

**Q3 (sedang): skema tautan sama di kedua varian**
- Ulangi: `npx expo config` untuk kedua varian; `scheme` selalu `kefintrack` (juga `exp+kefintrack` di manifest dev).
- Diharapkan: skema berbeda, mis. `kefintrack-dev`.
- Terjadi: bila kedua aplikasi terpasang, tautan `kefintrack://` bisa memunculkan pemilih aplikasi atau masuk ke aplikasi yang salah.

**Q4 (sedang): izin tidak perlu di manifest utama**
- Ulangi: baca `android/app/src/main/AndroidManifest.xml`.
- Diharapkan: hanya izin yang dipakai.
- Terjadi: `SYSTEM_ALERT_WINDOW`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE` ada di manifest utama, jadi diperkirakan ikut ke APK harian (release belum dibuild). Perbaikan bisa lewat `android.blockedPermissions`, paling lambat task 11; `SYSTEM_ALERT_WINDOW` tetap dibutuhkan menu dev.

**Q5 (ringan): perbaikan timeout Gradle hilang setelah `prebuild --clean`**
- Ulangi: ubah `networkTimeout`, lalu `npx expo prebuild --clean --platform android`.
- Diharapkan: DEPLOY.md mengingatkan untuk mengulang perubahan.
- Terjadi (perkiraan, tidak dijalankan): folder dibuat ulang dan dokumen tidak menyebutnya.

**Q6 (ringan): cara mengatur `APP_VARIANT` tidak dijelaskan**
- Ulangi: ikuti DEPLOY.md di PowerShell.
- Diharapkan: ada contoh `$env:APP_VARIANT='production'` dan cara menghapusnya.
- Terjadi: tidak ada; nilai itu bertahan selama sesi terminal dan memengaruhi perintah berikutnya.

**Q7 (ringan, untuk Memeng): `allowBackup=false` belum tentu menutup transfer antar-HP**
- Pada Android 12+, sebagian pabrikan tetap mengizinkan transfer perangkat-ke-perangkat. Tidak diuji; pertimbangkan `dataExtractionRules`.

### Verifikasi ulang (2026-12-27, tanpa build ulang)

- `bash scripts/cek.sh`: `Tests: 11 passed, 11 total`, `HASIL: SEMUA AMAN (4 pemeriksaan, 0 peringatan)`.
- HP (hanya baca): `id.kefintrack.app.dev` diperbarui 01:33, sesudah perubahan `app.config.ts`; skemanya `kefintrack-dev` dan `exp+kefintrack`.
- `expo config --type introspect` pada salinan konfigurasi tanpa folder `android/`: production hanya `kefintrack`; varian uji `kefintrack-dev` dan `exp+kefintrack`. Manifest release production belum dibuild.

| Temuan | Status |
|---|---|
| Q1 | Selesai lewat dokumen (prebuild --clean dan peringatan). Perilaku Expo CLI tetap sama, jadi urutan di DEPLOY.md wajib diikuti |
| Q2 | Selesai di dokumen; langkah rollback belum diuji |
| Q3 | Selesai dan terverifikasi (config, test, HP untuk varian uji) |
| Q4 | Dipindah ke task 11 (tercatat di TASK.md), masih terbuka |
| Q5 | Selesai |
| Q6 | Selesai |
| Q7 | Dipindah ke task 11 (tercatat di TASK.md), masih terbuka |
