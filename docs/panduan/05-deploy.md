# 5. Deploy dan monitoring

Kiki (DevOps) menulis `docs/DEPLOY.md` khusus proyek Anda. Halaman ini menjelaskan prinsip dan urutannya supaya Anda bisa memeriksa hasil kerjanya.

## Prinsip

1. **Deploy dari tag di `main`**, bukan dari branch. Tag menandai versi yang bisa dikembalikan kapan saja.
2. **Backup dulu**: database dan file unggahan.
3. **Staging dulu** bila ada. Jika tidak, deploy di jam sepi.
4. **Siapkan rollback sebelum deploy**, bukan setelah ada masalah.
5. Claude tidak deploy production sendiri. Ia butuh perintah **"deploy production"** dari Anda.

## Urutan deploy (web)

1. Semua PR fitur sudah merge, `main` terbaru: `git switch main && git pull`.
2. `bash scripts/cek.sh` hijau. `docs/QA.md` dan `docs/SECURITY.md` tidak punya temuan kritis atau tinggi yang terbuka.
3. Backup database dan file.
4. Buat tag versi (nomor naik tiap rilis: `v0.1.0`, `v0.1.1`, `v0.2.0`):
   ```
   git tag -a v0.1.0 -m "Rilis pertama: login dan transaksi"
   git push origin v0.1.0
   ```
5. Jalankan langkah di `docs/DEPLOY.md`. Contoh umum:
   - **Laravel**: `git fetch --tags && git checkout v0.1.0`, `composer install --no-dev --optimize-autoloader`, `php artisan migrate --force`, `php artisan config:cache`, `php artisan route:cache`, restart PHP-FPM/queue.
   - **CodeIgniter 3**: tarik tag, `composer install --no-dev` bila memakai Composer, jalankan migrasi, cek izin folder `application/logs` dan `cache`.
   - **React (build statis)**: `npm ci && npm run build`, salin isi `dist/` atau `build/` ke folder web server.
6. **Smoke test** (5 menit): halaman utama terbuka, login berhasil, satu alur utama berjalan (misalnya membuat satu transaksi), tidak ada error di log.
7. **Pantau 30-60 menit** setelah deploy. Jika ada yang tidak beres, langsung ke `06-revert.md` tingkat 3.

## Urutan rilis (mobile)

1. Naikkan nomor versi aplikasi (contoh Flutter: `version: 1.0.1+2` di `pubspec.yaml`) lewat PR biasa.
2. Buat tag seperti di atas.
3. Build rilis, contoh Flutter: `flutter build appbundle --release` (Android) atau `flutter build ipa` (iOS).
4. Tanda tangan memakai keystore. **Keystore dan password-nya tidak boleh masuk repo.** Simpan di tempat aman dan buat cadangan.
5. Bagikan ke penguji dulu (internal testing Play Console, TestFlight, atau Firebase App Distribution), baru rilis ke publik.
6. Backend yang dipakai aplikasi mobile harus kompatibel dengan versi aplikasi lama. Pengguna tidak langsung memperbarui.

## Monitoring minimal

| Yang dipantau | Contoh cara |
|---|---|
| Situs hidup atau mati | Uptime Kuma (dipasang sendiri) atau UptimeRobot, cek tiap 1-5 menit |
| Error aplikasi | `storage/logs/laravel.log`, `application/logs/`, atau layanan seperti Sentry |
| Server | pemakaian disk, memori, CPU; beri peringatan sebelum penuh |
| Backup | terjadwal harian; **coba restore** sebulan sekali, backup yang tidak pernah diuji tidak bisa dipercaya |
| Mobile | crash reporting (misalnya Firebase Crashlytics) |

Pasang alert ke Telegram atau email supaya Anda tahu sebelum pengguna mengeluh.

## Setelah deploy

- Catat di `docs/PROGRESS.md`: versi, tanggal, hasil smoke test. (Minta Mini lewat PR biasa.)
- Jangan menumpuk banyak fitur dalam satu rilis. Rilis kecil lebih mudah dilacak dan dikembalikan.
