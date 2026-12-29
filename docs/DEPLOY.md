# Build dan pemasangan Kefintrack

Bagian awal untuk development build; bagian "APK harian" untuk aplikasi yang dipakai sehari-hari.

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

Nilainya bertahan selama terminal terbuka, jadi hapus setelah selesai. Jangan menjalankan `npm run android` dengan varian production: hasilnya build debug ber-identitas aplikasi harian. APK harian dibuat dengan `npm run apk` (bagian "APK harian").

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

## APK harian ("Kefintrack")

Tidak ada server: "deploy" berarti memasang APK ke HP Bos. Data hanya ada di HP, jadi **jangan pernah uninstall "Kefintrack"**, dan jangan "Hapus data" di setelannya.

Semua perintah di bawah untuk **PowerShell** di root repo (bukan Git Bash: kata sandi harus bisa diketik tersembunyi).

### Variabel environment

| Variabel | Wajib | Isi |
|---|---|---|
| `JAVA_HOME`, `ANDROID_HOME` | Ya | Folder JDK 17 dan Android SDK |
| `KEFINTRACK_KEYSTORE` | Ya | Path lengkap keystore, **di luar repo** |
| `KEFINTRACK_KEY_ALIAS` | Tidak | Perlu hanya bila keystore berisi lebih dari satu kunci |

`APP_VARIANT` tidak perlu diisi: `npm run apk` memasang `production` sendiri, hanya untuk prosesnya. Tidak ada variabel untuk kata sandi.

### Keystore (sekali saja, dikerjakan Bos sendiri)

1. Buat folder di luar repo, lalu buat kunci. `keytool` meminta kata sandi dan nama; ketik sendiri, jangan bagikan ke siapa pun (termasuk ke chat).
   ```powershell
   New-Item -ItemType Directory "$HOME\kunci-kefintrack"
   & "$env:JAVA_HOME\bin\keytool.exe" -genkeypair -keystore "$HOME\kunci-kefintrack\kefintrack.jks" -alias kefintrack -keyalg RSA -keysize 4096 -validity 10000
   ```
2. Cadangkan **sebelum** memasang APK pertama:
   - file `kefintrack.jks` di dua tempat di luar komputer ini (mis. flashdisk dan penyimpanan pribadi);
   - kata sandinya di pengelola kata sandi atau kertas yang disimpan terpisah dari file.
3. Uji cadangan: `& "$env:JAVA_HOME\bin\keytool.exe" -list -v -keystore <path salinan>` harus menerima kata sandi. Catat baris `SHA256` di tempat aman.

Keystore atau kata sandi hilang berarti aplikasi tidak bisa diperbarui tanpa uninstall, dan data ikut hilang.

### Membuat APK dari tag rilis

Prasyarat: PR sudah di-merge, `docs/QA.md` dan `docs/SECURITY.md` tanpa temuan kritis atau tinggi yang terbuka, dan tag sudah disetujui Bos.

1. Ambil versi yang akan dirilis:
   ```powershell
   git switch main; git pull
   git tag -a v0.1.0 -m "APK harian pertama"   # hanya atas perintah Bos
   git push origin v0.1.0
   git status --short                           # harus kosong
   git checkout v0.1.0
   npm ci
   ```
2. Di Git Bash: `bash scripts/cek.sh` harus hijau.
3. Di PowerShell:
   ```powershell
   $env:KEFINTRACK_KEYSTORE = "$HOME\kunci-kefintrack\kefintrack.jks"
   npm run apk
   ```
   Jalankan langsung, tanpa pipa atau pengalihan (mis. `| Tee-Object`); script menolaknya. Script menjalankan `prebuild --clean` dan `assembleRelease` sebagai production, lalu `apksigner` bertanya kata sandi (tidak tampil saat diketik). APK hanya disimpan sebagai `dist\kefintrack-<versi>-<versionCode>.apk` bila lolos semua pemeriksaan: bukan kunci debug, package `id.kefintrack.app`, skema `kefintrack` saja, tidak debuggable, tanpa cleartext, `allowBackup=false`, ada `dataExtractionRules` (S-03), tanpa tiga izin S-01.

   **Pasang hanya file di `dist\`.** Folder `android\` dihapus lagi di akhir proses.
4. Salin APK itu ke folder cadangan di luar repo (`prebuild --clean` tidak menghapus `dist\`, tetapi folder itu tidak di-commit).

### Backup sebelum memasang

- Keystore dan kata sandi sudah dicadangkan (lihat atas).
- APK versi sebelumnya disimpan, beserta tag dan `versionCode`-nya.
- **Data transaksi belum bisa dicadangkan**: backup Drive baru ada di fase 6, export di fase 7, dan APK release tidak bisa dibaca lewat adb. Satu-satunya pelindung data adalah tidak pernah uninstall atau menghapus data.

### Pindah HP

Data **tidak ikut** tersalin, baik lewat cadangan Google maupun "pindahkan data dari HP lama" (keputusan Bos, SECURITY S-03).

- **Sebelum fase 6 selesai tidak ada cara memindahkan data.** Jangan reset, jual, atau lepas HP lama selama datanya masih diperlukan.
- Setelah fase 6: di HP lama jalankan "Backup sekarang" dan pastikan filenya ada di Drive. Di HP baru pasang APK (keystore yang sama), hubungkan akun Google yang sama, lalu pulihkan. Baru sesudah jumlah datanya cocok, hapus HP lama.
- PIN, sidik jari, dan API key Gemini tidak ada di backup: isi ulang di HP baru. Foto nota juga tidak termasuk dalam rancangan file backup.

### Memasang

```powershell
adb devices                                        # HP tampil sebagai "device"
$apk = 'dist\<nama file>.apk'                      # salin dari baris "APK lolos pemeriksaan"
adb install -r $apk
```

Jangan menebak nama file: APK versi lama tetap ada di `dist\`. Bila `npm run apk` berakhir `GAGAL`, tidak ada APK baru untuk dipasang.

"Kefintrack" terpasang di samping "Kefintrack Dev". Bila gagal, **berhenti, jangan uninstall**:

| Pesan | Arti | Tindakan |
|---|---|---|
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE` | Kunci berbeda dari yang terpasang | Pakai keystore asli |
| `INSTALL_FAILED_VERSION_DOWNGRADE` | `versionCode` lebih kecil | Naikkan `VERSION_CODE` di `app.config.ts`, bangun lagi |

Setiap APK baru untuk HP menaikkan `VERSION_CODE` di `app.config.ts` lewat PR.

### Smoke test dan cek manual

1. `& "$env:ANDROID_HOME\build-tools\36.0.0\apksigner.bat" verify --print-certs $apk` (`$apk` dari bagian "Memasang"): nama sertifikat adalah isian Bos, bukan `CN=Android Debug`.
2. `adb shell dumpsys package id.kefintrack.app | Select-String versionCode`: nomornya sesuai APK.
3. Cabut kabel, matikan Metro, nyalakan mode pesawat. Buka "Kefintrack": Beranda tampil.
4. Catat satu pengeluaran, ubah, tutup penuh dari daftar aplikasi terbaru, buka lagi: datanya masih ada.
5. Setelan > Aplikasi > Kefintrack > Izin: tidak ada izin penyimpanan atau "tampil di atas aplikasi lain".
6. Bila aplikasi menutup sendiri: sambungkan HP, `adb logcat -b crash -d`, kirim hasilnya.

### Rollback APK harian

**BELUM DIUJI** (keystore dan APK harian belum ada).

- Build atau pemeriksaan gagal: tidak ada yang terpasang, HP tidak berubah.
- APK baru bermasalah: pasang kode lama dengan nomor **lebih tinggi**. Android menolak nomor lebih kecil, dan jalan lain (uninstall) menghapus data.
  1. `git checkout <tag-lama>` lalu `npm ci`.
  2. Di `app.config.ts`, isi `VERSION_CODE` dengan angka di atas yang sekarang terpasang.
  3. `npm run apk`, lalu `adb install -r dist\<file>.apk` dengan keystore yang sama.
  4. `git restore app.config.ts; git switch main`, lalu revert PR yang salah (`docs/panduan/06-revert.md`).
  5. Lewat PR, naikkan `VERSION_CODE` di `main` menjadi **lebih tinggi** dari angka di langkah 2, sebelum membuat APK berikutnya.
- **Database:** kode lama membaca database yang sudah dimigrasi versi baru. Migrasi yang hanya menambah biasanya aman; bila migrasi baru mengubah atau menghapus kolom, jangan rollback, perbaiki maju (versi baru).

Latihan rollback setelah APK pertama (`VERSION_CODE` 1) terpasang:

1. Catat satu transaksi.
2. `git checkout <tag yang sama>`, ubah `VERSION_CODE` menjadi 2 di `app.config.ts`, lalu `npm run apk`.
3. `adb install -r` file yang baru, pastikan transaksi masih ada.
4. `git restore app.config.ts; git switch main`.
5. HP sekarang di `VERSION_CODE` 2, sedangkan `main` masih 1. Lewat PR, naikkan `VERSION_CODE` di `main` minimal menjadi 3; bila tidak, APK rilis berikutnya ditolak `INSTALL_FAILED_VERSION_DOWNGRADE`.

Setelah lulus, ganti tanda "BELUM DIUJI" dengan tanggalnya.

### Kembali ke development

`npm run apk` menghapus folder `android/` (varian production) saat selesai, baik sukses maupun gagal, sehingga `npm run android` berikutnya membuat ulang varian uji.

Bila proses dihentikan paksa (`Ctrl+C`, terminal ditutup) atau muncul peringatan gagal hapus, `android/` masih **varian production**. Sebelum `npm run android`:

```powershell
Remove-Item Env:APP_VARIANT -ErrorAction SilentlyContinue
npx expo prebuild --clean --platform android
```

### Monitoring

Tanpa server, jadi tidak ada uptime, disk, atau backup terjadwal. Crash reporting belum dipasang (butuh pustaka baru dan pengiriman data ke luar, menunggu keputusan Bos); untuk sekarang pakai `adb logcat -b crash -d`.
