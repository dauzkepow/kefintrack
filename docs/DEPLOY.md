# Build dan pemasangan Kefintrack

Baru mencakup development build (task 1). APK harian, tanda tangan, dan keystore ditambahkan di task 11.

## Prasyarat

- JDK 17, Android SDK, path panjang Windows aktif.
- Variabel environment: `JAVA_HOME`, `ANDROID_HOME`, dan `%JAVA_HOME%\bin` di PATH. Setelah mengubahnya, tutup dan buka lagi VS Code atau terminal.
- `APP_VARIANT` (opsional): kosong = "Kefintrack Dev" (`id.kefintrack.app.dev`); `production` = aplikasi harian (`id.kefintrack.app`).
- HP dengan USB atau wireless debugging; `adb devices` menampilkannya.

## Perintah

| Kapan | Perintah |
|---|---|
| Pertama kali, atau setelah menambah modul native | `npm run android` |
| Setelah mengubah `app.config.ts` atau mengganti `APP_VARIANT` | `npx expo prebuild --clean --platform android`, lalu `npm run android` |
| Sehari-hari (hanya mengubah TypeScript) | `npm start`, lalu buka "Kefintrack Dev" di HP |

HP dan komputer harus satu jaringan Wi-Fi (atau HP tersambung kabel USB). Hentikan dengan `Ctrl+C`.

`npm run android` tidak membuat ulang folder `android/` yang sudah ada, sehingga tanpa `prebuild --clean` identitas varian lama tetap dipakai. Folder `android/` tidak di-commit.

**Peringatan:** bila pemasangan gagal (mis. tanda tangan berbeda), **jangan uninstall aplikasi harian "Kefintrack"**. Datanya ikut hilang. Berhenti dan periksa varian yang sedang dibuild.

## Varian di PowerShell

| Tujuan | Perintah |
|---|---|
| Lihat nilai sekarang | `$env:APP_VARIANT` |
| Pilih production | `$env:APP_VARIANT = 'production'` |
| Kembali ke varian uji | `Remove-Item Env:APP_VARIANT` |

Nilainya bertahan selama terminal terbuka, jadi hapus setelah selesai. Jangan menjalankan `npm run android` dengan varian production: hasilnya build debug ber-identitas aplikasi harian. APK harian mengikuti langkah task 11.

## Kalau build gagal

- `gradle-...-bin.zip failed: timeout (10000ms)`: unduhan Gradle pertama kali melewati batas 10 detik. Di `android/gradle/wrapper/gradle-wrapper.properties`, ubah `networkTimeout=10000` menjadi `180000`, lalu jalankan lagi.
- `prebuild --clean` membuat ulang `android/`, jadi perubahan `networkTimeout` hilang. Ulangi perubahan itu bila timeout muncul lagi (bila Gradle sudah pernah terunduh, tidak perlu).
- Build pertama memakan sekitar 22 menit karena mengunduh NDK 27.1 dan Build-Tools 35.

## Rollback development build

Belum diuji. Dipakai bila build baru rusak dan perlu kembali ke commit sebelumnya.

1. Simpan atau commit dulu pekerjaan yang belum selesai, lalu `git checkout <commit-atau-branch-lama>`.
2. `npm ci`
3. `Remove-Item Env:APP_VARIANT -ErrorAction SilentlyContinue`
4. `npx expo prebuild --clean --platform android`
5. `npx expo run:android` (dipakai langsung, karena arti `npm run android` bisa berbeda di commit lama)

Commit sebelum task 1 belum punya development build (tanpa applicationId), jadi untuk kembali ke sana cukup hapus "Kefintrack Dev".

Menghapus aplikasi uji: `adb uninstall id.kefintrack.app.dev`. Ini menghapus data varian uji. **Jangan pernah** menghapus `id.kefintrack.app` (aplikasi harian), karena datanya ikut hilang.
