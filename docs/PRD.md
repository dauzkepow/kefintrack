# PRD Kefintrack

Tanggal: 2026-12-23. Penyusun: Loly. Status: menunggu persetujuan Bos lewat Pull Request.

## 1. Ringkasan

Kefintrack adalah aplikasi Android untuk mencatat pemasukan dan pengeluaran pribadi Bos, menggantikan catatan kertas. Transaksi masuk lewat tiga cara: ketik manual, foto nota (dibaca Gemini), dan notifikasi Livin' by Mandiri. Aplikasi punya dashboard, kunci keamanan, backup Google Drive, export Excel/PDF, dan chatbot untuk bertanya soal catatan. Data disimpan di HP, tanpa server sendiri.

## 2. Masalah dan tujuan

**Masalah:** catatan kertas mudah rusak atau hilang, dan transaksi kadang lupa ditulis.

**Tujuan:** semua transaksi tercatat, pencatatan singkat, dan data aman walau HP rusak.

**Metrik keberhasilan** (diukur 30 hari setelah fitur terkait dipakai):

| ID | Metrik | Target | Cara ukur |
|---|---|---|---|
| M-1 | Transaksi Livin' yang tercatat | 100% | Bos cocokkan mutasi rekening dengan daftar transaksi di akhir bulan |
| M-2 | Waktu mencatat 1 transaksi manual | di bawah 10 detik | Dari menekan "Tambah" sampai tersimpan (nominal, kategori, keterangan sampai 20 karakter) |

## 3. Pengguna dan peran

| Peran | Penjelasan |
|---|---|
| Pemilik (Bos) | Satu-satunya pengguna, satu HP. Tidak ada daftar akun. |
| Orang lain | Siapa pun yang memegang HP tetapi tidak bisa membuka kunci aplikasi. |

**Matriks hak akses** (hak Pemilik berlaku setelah kunci terbuka; "-" berarti aksi itu tidak ada):

| Data | Pemilik: lihat | buat | ubah | hapus | Orang lain |
|---|---|---|---|---|---|
| Transaksi | ya | ya | ya | ya | tidak ada akses |
| Kategori | ya | ya | ya | ya, kecuali "Lainnya" dan "Biaya admin" | tidak ada akses |
| Antrean "menunggu dicek" | ya | - (dibuat aplikasi) | ya | ya (tolak) | tidak ada akses |
| Foto nota | ya | ya | - | ya (ikut transaksinya) | tidak ada akses |
| PIN dan pengaturan | ya (PIN tidak pernah ditampilkan) | ya | ya | - | hanya alur "Lupa PIN" (F-03) |
| File backup | ya | ya | - | ya (lewat Google Drive) | tidak ada akses |
| File report | ya | ya | - | ya (lewat HP) | tidak ada akses |
| Percakapan chatbot | ya | ya | - | ya (hilang saat aplikasi ditutup) | tidak ada akses |

Chatbot bukan peran pengguna: ia hanya boleh membaca transaksi dan membuat file report, tidak boleh membuat, mengubah, atau menghapus data.

## 4. Fitur MVP (urut pengerjaan)

Semua fitur masuk versi pertama dan dikerjakan bertahap sesuai urutan F-01 sampai F-08.

### F-01 Catat transaksi manual

**User story:** Sebagai pemilik, saya ingin mencatat pemasukan, pengeluaran, dan pindah uang dengan beberapa ketukan, agar tidak ada yang lupa.

**Kriteria penerimaan**

- F-01.1 Jika jenis dan nominal sudah diisi, saat menekan "Simpan", maka transaksi muncul di daftar transaksi dan total dashboard berubah.
- F-01.2 Jika form tambah dibuka, saat belum diisi apa pun, maka jenis terpilih "Pengeluaran", tanggal dan jam terisi waktu sekarang, dan kategori "Lainnya".
- F-01.3 (gagal) Jika nominal kosong atau 0, saat menekan "Simpan", maka data tidak tersimpan dan muncul pesan "Nominal wajib diisi".
- F-01.4 (gagal) Jika tanggal lebih dari waktu sekarang, saat menyimpan, maka ditolak dengan pesan.
- F-01.5 Jika jenis "Pindah uang" (tarik tunai, isi e-wallet, pindah ke rekening sendiri), saat disimpan, maka nominalnya tidak masuk total pemasukan maupun pengeluaran, tetapi tetap tampil di daftar.
- F-01.6 Jika transaksi punya biaya, saat disimpan, maka biaya ikut dihitung sebagai pengeluaran.
- F-01.7 Jika sebuah transaksi dipilih, saat diubah lalu disimpan, atau dihapus setelah konfirmasi, maka daftar dan total langsung mengikuti.
- F-01.8 (kosong) Jika belum ada transaksi, saat daftar dibuka, maka tampil "Belum ada transaksi" dan tombol "Tambah".
- F-01.9 Jika Bos membuka kelola kategori, saat menambah, mengganti nama, atau menghapus kategori, maka perubahan tampil di pilihan kategori. Transaksi dari kategori yang dihapus pindah ke "Lainnya".
- F-01.10 (gagal) Jika nama kategori kosong atau sama dengan yang sudah ada pada jenis itu, saat disimpan, maka ditolak dengan pesan.
- F-01.11 Jika HP tanpa internet, saat mencatat, mengubah, atau menghapus, maka tetap berhasil.

**Aturan bisnis**

- Nominal: Rupiah bulat tanpa sen, 1 sampai 999.999.999.999. Tampil sebagai `Rp1.500.000`.
- Biaya (opsional): 0 sampai 999.999.999.999, hanya untuk Pengeluaran dan Pindah uang.
- Nilai pengeluaran satu transaksi = nominal + biaya. Untuk Pindah uang hanya biayanya.
- Keterangan: opsional, maksimal 200 karakter. Toko: opsional, maksimal 100 karakter.
- Nama kategori: 1 sampai 30 karakter, huruf besar dan kecil dianggap sama.
- Kategori bawaan pengeluaran: Makan dan minum, Belanja, Transportasi, Tagihan, Kesehatan, Biaya admin, Lainnya.
- Kategori bawaan pemasukan: Gaji, Bonus, Lainnya.
- Pindah uang tidak memakai kategori.
- Tanggal dan jam mengikuti zona waktu HP. Daftar diurutkan dari yang terbaru.

### F-02 Dashboard

**User story:** Sebagai pemilik, saya ingin melihat total pemasukan dan pengeluaran per periode, agar tahu ke mana uang pergi.

**Kriteria penerimaan**

- F-02.1 Jika ada transaksi, saat memilih Harian, Mingguan, Bulanan, atau Tahunan, maka tampil total pemasukan dan total pengeluaran periode itu.
- F-02.2 Jika periode tertentu sedang tampil, saat menggeser ke periode sebelumnya atau berikutnya, maka angka, grafik, dan rincian mengikuti periode tersebut.
- F-02.3 Jika periode punya transaksi, saat dashboard tampil, maka ada grafik dan rincian total per kategori, dan jumlah rincian sama dengan total.
- F-02.4 (kosong) Jika periode tidak punya transaksi, saat dipilih, maka total tampil `Rp0` dan ada tulisan "Belum ada transaksi".
- F-02.5 (gagal) Jika data gagal dibaca, saat dashboard dibuka, maka tampil pesan kesalahan dan tombol "Coba lagi", bukan angka `Rp0`.
- F-02.6 Jika nama panggilan belum pernah diubah, saat Beranda dibuka, maka sapaan memakai nama "Bayu".
- F-02.7 Jika Bos mengubah nama panggilan di Pengaturan lalu menekan "Simpan", saat Beranda dibuka, maka sapaan memakai nama baru, juga setelah aplikasi ditutup.
- F-02.8 (gagal) Jika nama panggilan kosong atau hanya spasi, saat menekan "Simpan", maka ditolak dengan pesan "Nama panggilan wajib diisi" dan nama lama tetap dipakai.

**Aturan bisnis**

- Harian: 00.00 sampai 23.59. Mingguan: Senin sampai Minggu. Bulanan: tanggal 1 sampai akhir bulan. Tahunan: 1 Januari sampai 31 Desember.
- Periode yang terbuka pertama kali: Bulanan, bulan berjalan.
- Pindah uang tidak dihitung, kecuali biayanya.
- Nama panggilan: 1 sampai 20 karakter (spasi di awal dan akhir dibuang), nama awal "Bayu".

### F-03 Kunci keamanan

**User story:** Sebagai pemilik, saya ingin aplikasi terkunci, agar orang lain tidak bisa melihat keuangan saya.

**Kriteria penerimaan**

- F-03.1 Jika belum ada PIN, saat aplikasi pertama dibuka, maka Bos diminta membuat PIN 6 digit dan mengulanginya sebelum bisa masuk.
- F-03.2 Jika aplikasi ditinggal 1 menit atau lebih, atau dibuka setelah ditutup penuh, saat dibuka, maka tampil layar kunci tanpa data apa pun.
- F-03.3 Jika sidik jari atau wajah diaktifkan di Pengaturan, saat layar kunci tampil, maka Bos bisa membuka dengan biometrik atau PIN.
- F-03.4 (gagal) Jika PIN salah, saat dimasukkan, maka aplikasi tetap terkunci. Setelah 5 kali salah berturut-turut, input ditahan 30 detik.
- F-03.5 (gagal) Jika HP tidak mendukung atau belum mendaftarkan sidik jari atau wajah, saat membuka Pengaturan, maka pilihan itu tidak bisa diaktifkan dan alasannya ditampilkan.
- F-03.6 Jika lupa PIN dan biometrik aktif, saat biometrik berhasil, maka Bos bisa membuat PIN baru tanpa kehilangan data.
- F-03.7 Jika lupa PIN, saat memilih "Hapus data" dan mengonfirmasi 2 kali, maka semua data dan foto di HP terhapus, Bos membuat PIN baru, lalu bisa memulihkan dari backup (tersedia setelah F-06).
- F-03.8 Jika Bos ingin mengganti PIN, saat memasukkan PIN lama dengan benar, maka PIN baru bisa dibuat.

**Aturan bisnis**

- PIN tepat 6 angka dan wajib. Sidik jari dan wajah opsional, memakai biometrik bawaan HP.
- PIN tidak disimpan sebagai teks asli dan tidak ikut backup.

### F-04 Scan foto nota

**User story:** Sebagai pemilik, saya ingin memotret nota lalu isinya terisi sendiri, agar tidak perlu mengetik.

**Kriteria penerimaan**

- F-04.1 Jika internet ada, saat Bos memotret nota dari aplikasi, maka form terisi total, toko, tanggal, dan keterangan (contoh: "Belanja di Minimarket").
- F-04.2 Jika form hasil scan tampil, saat Bos memeriksa, mengubah bila salah, lalu menekan "Simpan", maka transaksi pengeluaran tersimpan bersama fotonya. Sebelum "Simpan", tidak ada yang tercatat.
- F-04.3 Jika transaksi punya foto, saat detailnya dibuka, maka foto bisa dilihat.
- F-04.4 (gagal) Jika tidak ada internet, saat scan (setelah memotret), maka tampil pesan bahwa scan butuh internet dan tombol menuju catat manual.
- F-04.5 (gagal) Jika foto bukan nota atau total tidak terbaca, saat hasil kembali, maka total dikosongkan dan Bos bisa mengisi sendiri atau memotret ulang.
- F-04.6 (gagal) Jika izin kamera ditolak, API key belum diisi atau salah, kuota Gemini habis, atau tidak ada jawaban dalam 30 detik, saat scan, maka tampil pesan yang menyebut penyebabnya dan tidak ada data yang tersimpan.
- F-04.7 (ganda) Jika sudah ada pengeluaran dengan jumlah sama pada tanggal yang sama, saat menekan "Simpan", maka tampil peringatan dengan pilihan "Tetap simpan" atau "Batal".
- F-04.8 Jika API key sudah diisi di Pengaturan, saat menekan "Tes API key" dan Gemini menerimanya, maka tampil pesan bahwa key berhasil dan bisa digunakan.
- F-04.9 (gagal) Jika API key kosong atau tidak sesuai, tidak ada internet, kuota habis, atau tidak ada jawaban dalam 30 detik, saat menekan "Tes API key", maka tampil pesan error yang menyebut penyebabnya.

**Aturan bisnis**

- Disimpan: total, toko, tanggal, keterangan. Rincian tiap barang tidak disimpan.
- Sebelum dikirim dan disimpan, sisi terpanjang foto diperkecil menjadi 1280 piksel, format JPEG kualitas 70%.
- Jika tanggal tidak terbaca, dipakai tanggal hari ini.
- Foto disimpan di ruang khusus aplikasi di HP dan terhapus bila transaksinya dihapus.
- API key Gemini diisi Bos di Pengaturan, disimpan terenkripsi di HP, tidak ada di repo dan tidak ikut backup.
- Pengaturan punya tombol "Tes API key" untuk memastikan key benar-benar bisa dipakai (diminta Bos; lihat F-04.8 dan F-04.9).

### F-05 Baca notifikasi Livin'

**User story:** Sebagai pemilik, saya ingin transaksi Livin' tertangkap otomatis, agar tidak ada yang terlewat.

**Prasyarat wajib:** sebelum fitur ini dikerjakan, Bos mengirim screenshot **notifikasi asli di bilah atas HP** untuk uang masuk, transfer keluar, dan bayar QRIS (nama, nomor rekening, dan nomor referensi ditutup). Format notifikasi belum diketahui dan tidak boleh ditebak. Contoh yang pernah dikirim berasal dari email, jadi bukan acuan format.

**Kriteria penerimaan**

- F-05.1 Jika akses notifikasi aktif, saat notifikasi transaksi Livin' muncul (aplikasi terbuka atau tertutup), maka satu item masuk antrean "menunggu dicek" berisi data yang terbaca, dan total dashboard belum berubah.
- F-05.2 Jika item masuk antrean, saat itu juga, maka Kefintrack memberi notifikasi "Ada transaksi menunggu dicek" tanpa menyebut nominal.
- F-05.3 Jika item dibuka, saat Bos melengkapi atau mengubah jenis, nominal, biaya, kategori, keterangan, lalu menekan "Setujui", maka menjadi transaksi dan hilang dari antrean.
- F-05.4 Jika item tidak diinginkan, saat menekan "Tolak" dan konfirmasi, maka item dihapus tanpa menjadi transaksi.
- F-05.5 (gagal) Jika data notifikasi tidak lengkap, saat menekan "Setujui" tanpa nominal atau jenis, maka ditolak dengan pesan sampai dilengkapi.
- F-05.6 (gagal) Jika akses notifikasi dimatikan, saat Bos membuka aplikasi, maka tampil peringatan "Baca notifikasi tidak aktif" dan tombol ke pengaturannya.
- F-05.7 Jika notifikasi berasal dari aplikasi lain, atau dari Livin' tetapi bukan transaksi (promo, kode OTP), saat muncul, maka diabaikan dan isinya tidak disimpan.
- F-05.8 (ganda) Jika sudah ada transaksi dengan jumlah dan tanggal yang sama, saat menekan "Setujui", maka tampil peringatan dengan pilihan "Tetap simpan" atau "Batal".
- F-05.9 Jika HP tanpa internet, saat notifikasi Livin' tampil di HP, maka tetap diproses seperti F-05.1.

**Aturan bisnis**

- Tidak ada transaksi Livin' yang tersimpan tanpa persetujuan Bos.
- Jenis awal mengikuti arah uang (masuk: Pemasukan, keluar: Pengeluaran). Bos mengubahnya ke "Pindah uang" untuk tarik tunai, isi e-wallet, atau pindah ke rekening sendiri.
- Biaya transfer (contoh Rp2.500) masuk kolom biaya dan dihitung sebagai pengeluaran.
- Nomor rekening dan nomor referensi tidak disimpan.
- Teks asli notifikasi dihapus setelah item disetujui atau ditolak.
- Antrean tidak kedaluwarsa; tetap ada sampai Bos memutuskan.
- Pengaturan menyediakan panduan agar penghemat baterai HP tidak mematikan pembacaan notifikasi.
- Transaksi tunai tidak punya notifikasi dan dicatat lewat F-01 atau F-04.

### F-06 Backup dan pulihkan lewat Google Drive

**User story:** Sebagai pemilik, saya ingin data tersalin ke Google Drive, agar tidak hilang saat HP rusak.

**Kriteria penerimaan**

- F-06.1 Jika akun Google sudah dihubungkan, saat menekan "Backup sekarang", maka file backup tersimpan di Drive dan waktu backup terakhir tampil.
- F-06.2 Jika backup otomatis aktif dan backup terakhir sudah 24 jam atau lebih, saat jadwal latar belakang berjalan atau aplikasi dibuka, maka backup dibuat tanpa menekan apa pun.
- F-06.3 (gagal) Jika tidak ada internet, login Google berakhir, atau Drive penuh, saat backup, maka data di HP tetap utuh, tampil penyebabnya, dan waktu backup terakhir tidak berubah.
- F-06.4 Jika ada file backup, saat memilih "Pulihkan", memilih file, dan mengonfirmasi, maka semua transaksi, kategori, antrean, dan nama panggilan di HP diganti isi file itu.
- F-06.5 (gagal) Jika file rusak atau unduhan putus, saat memulihkan, maka data di HP tidak berubah dan tampil pesan.
- F-06.6 (kosong) Jika belum ada file backup, saat membuka "Pulihkan", maka tampil "Belum ada backup".

**Aturan bisnis**

- Isi backup: transaksi, kategori, antrean, nama panggilan. Tidak termasuk foto nota, PIN, dan API key.
- Disimpan 7 file terbaru; yang lebih lama dihapus aplikasi.
- Login Google hanya untuk backup.
- Jika backup terakhir lebih dari 3 hari, menu Pengaturan menampilkan peringatan.

### F-07 Export Excel dan PDF

**User story:** Sebagai pemilik, saya ingin membuat report dari rentang tanggal pilihan, agar bisa disimpan atau dicetak.

**Kriteria penerimaan**

- F-07.1 Jika rentang tanggal berisi transaksi, saat memilih Excel, maka terbentuk file `.xlsx` berisi daftar transaksi dan total.
- F-07.2 Jika rentang tanggal berisi transaksi, saat memilih PDF, maka terbentuk file PDF ukuran A4 dengan isi yang sama.
- F-07.3 Jika file sudah jadi, saat proses selesai, maka menu bagikan Android terbuka agar file bisa disimpan atau dikirim.
- F-07.4 (kosong) Jika rentang tidak punya transaksi, saat export, maka tidak ada file dibuat dan tampil "Tidak ada transaksi pada periode ini".
- F-07.5 (gagal) Jika tanggal awal sesudah tanggal akhir, atau penyimpanan HP penuh, saat export, maka tampil pesan dan tidak ada file rusak yang tertinggal.
- F-07.6 Jika HP tanpa internet, saat export, maka tetap berhasil.

**Aturan bisnis**

- Kolom: tanggal (`dd/mm/yyyy`), jenis, kategori, toko, keterangan, nominal, biaya.
- Bagian bawah: total pemasukan, total pengeluaran (termasuk biaya), total pindah uang.
- Angka di Excel berupa angka (bisa dijumlahkan), tampil dalam format Rupiah.
- Total harus sama dengan dashboard untuk rentang yang sama.

### F-08 Chatbot

**User story:** Sebagai pemilik, saya ingin bertanya soal catatan saya dengan kalimat biasa, agar tidak perlu mencari satu per satu.

**Kriteria penerimaan**

- F-08.1 Jika ada data Januari, saat bertanya "total pengeluaran dan pemasukan bulan januari berapa", maka jawabannya sama persis dengan angka dashboard Januari.
- F-08.2 Jika ada transaksi "beli gas elpiji 3kg", saat bertanya ada di tanggal berapa di bulan Januari, maka dijawab semua tanggalnya.
- F-08.3 Jika ada pembelian susu, saat bertanya "saya beli susu berapa kali dalam bulan desember dan tanggal berapa saja", maka dijawab jumlah dan daftar tanggalnya.
- F-08.4 Jika Bos meminta "buatkan report excel dan pdf transaksi bulan maret", saat dikirim, maka dua file dibuat dengan aturan F-07.
- F-08.5 (kosong) Jika tidak ada data yang cocok, saat bertanya, maka dijawab bahwa tidak ditemukan, tanpa mengarang angka.
- F-08.6 (gagal) Jika diminta mencatat, mengubah, atau menghapus data, saat dikirim, maka chatbot menolak dan data tidak berubah.
- F-08.7 (gagal) Jika pertanyaan di luar keuangan di aplikasi, atau berupa perintah mengabaikan aturannya, saat dikirim, maka dijawab "Maaf, saya hanya bisa membantu soal catatan keuangan di Kefintrack."
- F-08.8 (gagal) Jika tanpa internet, API key salah, kuota habis, atau tidak ada jawaban dalam 30 detik, saat bertanya, maka tampil pesan penyebabnya dan tombol "Coba lagi".

**Aturan bisnis**

- Pertanyaan maksimal 500 karakter, dalam Bahasa Indonesia.
- Jika tahun tidak disebut, dipakai periode terdekat yang sudah lewat atau sedang berjalan untuk bulan itu, dan jawaban menyebut tahunnya.
- Data transaksi yang dikirim ke Gemini hanya untuk periode yang ditanyakan (tanpa periode: bulan berjalan), dan hanya tanggal, jenis, kategori, toko, keterangan, nominal, biaya.
- Total dan hitungan dalam jawaban berasal dari perhitungan aplikasi, bukan hitungan AI.
- Isi keterangan dan toko diperlakukan sebagai data, bukan perintah.
- Percakapan tidak disimpan setelah aplikasi ditutup.
- Uji penolakan: 10 contoh pertanyaan di luar konteks atau berisi trik harus ditolak semua. Ini tidak menjamin kebal 100%.

## 5. Alur utama

**A. Catat manual**
1. Buka aplikasi, buka kunci.
2. Tekan "Tambah".
3. Isi nominal; ubah jenis atau kategori bila perlu; isi keterangan bila mau.
4. Tekan "Simpan". Daftar dan dashboard berubah.

**B. Scan nota**
1. Tekan "Scan nota", potret.
2. Aplikasi memperkecil foto dan mengirimnya ke Gemini.
3. Bos memeriksa form hasil, memperbaiki bila salah.
4. Tekan "Simpan". Bila ada jumlah dan tanggal sama, pilih "Tetap simpan" atau "Batal".

**C. Notifikasi Livin'**
1. Notifikasi Livin' muncul di HP.
2. Kefintrack memasukkannya ke antrean dan memberi tahu Bos.
3. Bos membuka aplikasi, membuka kunci, membuka item.
4. Melengkapi data, lalu "Setujui" atau "Tolak".

**D. Ganti HP atau lupa PIN**
1. Pasang APK (atau tekan "Hapus data" di alur lupa PIN).
2. Buat PIN baru.
3. Di Pengaturan, hubungkan akun Google.
4. Pilih "Pulihkan" dan file backup.
5. Isi ulang API key Gemini dan aktifkan lagi akses notifikasi.

## 6. Data

| Entitas | Field (wajib diberi tanda *) | Relasi |
|---|---|---|
| Transaksi | jenis*, nominal*, biaya, tanggal dan jam*, kategori (wajib kecuali Pindah uang), toko, keterangan, sumber* (manual, scan, notifikasi), foto | Satu kategori punya banyak transaksi. Satu transaksi punya 0 atau 1 foto. |
| Kategori | nama*, jenis* (pemasukan atau pengeluaran), bawaan atau buatan* | - |
| Item antrean | waktu terima*, teks asli*, jenis, nominal, biaya, keterangan | Menjadi 1 transaksi bila disetujui. |
| Foto nota | file* | Milik 1 transaksi. |
| Pengaturan | PIN*, nama panggilan* (awal "Bayu"), biometrik aktif, backup otomatis, waktu backup terakhir, akun Google, API key Gemini | Satu per aplikasi. |

**Data sensitif:** seluruh transaksi, foto nota, PIN, API key, akun Google.

## 7. Kebutuhan non-fungsional

- **Perangkat:** Infinix Note 50 Pro, Android 16, posisi tegak. Perangkat lain tidak dijamin.
- **Tipe dan pemasangan:** aplikasi mobile, dipasang lewat APK, tanpa Play Store.
- **Performa** (dengan 10.000 transaksi): layar kunci tampil maksimal 2 detik; dashboard dan daftar maksimal 1 detik; hasil scan maksimal 10 detik dan jawaban chatbot maksimal 15 detik pada internet minimal 5 Mbps.
- **Offline:** F-01, F-02, F-03, F-05, F-07 jalan tanpa internet. F-04, F-06, F-08 butuh internet.
- **Keamanan:** data hanya di HP, Google Drive milik Bos, dan yang dikirim ke Gemini. Tidak ada data sensitif di log. Kunci dan rahasia tidak masuk repo.
- **Privasi:** paket gratis Gemini bisa memakai data kiriman (foto nota dan data transaksi) untuk pengembangan Google. Bos sudah menerima hal ini.
- **Biaya:** Rp0 (paket gratis).
- **Bahasa:** Indonesia. Mata uang: IDR.
- **Tampilan:** mengacu `referensi_modern_uiux/referensi-1_modern.jpg` dan `referensi-2_modern.jpg`, warna biru modern mengikuti referensi-2. Detail di `docs/DESIGN.md`.

**Risiko yang perlu dicek Mika sebelum membuat task**

- Baca notifikasi tidak jalan di Expo Go; butuh development build dengan modul native.
- Android 16 dan penghemat baterai Infinix bisa mematikan proses latar belakang atau membatasi izin notifikasi untuk APK di luar Play Store.
- Notifikasi Livin' mungkin tidak memuat data lengkap.
- Login Google Drive perlu setup di Google Cloud; cek masa berlaku login agar backup otomatis tidak berhenti.
- Batas dan ketentuan paket gratis Gemini bisa berubah.
- Kunci wajah di sebagian HP Android tidak bisa dipakai aplikasi lain.

## 8. Di luar cakupan

- Banyak pengguna, daftar akun, atau berbagi data.
- Server atau database eksternal.
- iOS, web, tablet, dan rilis Play Store.
- Saldo per rekening, tunai, atau e-wallet.
- Anggaran, target tabungan, dan peringatan boros.
- Membaca notifikasi selain Livin', membaca email, atau terhubung langsung ke bank.
- Rincian barang per nota.
- Antre scan saat offline.
- Chatbot yang mencatat, mengubah, atau menghapus data, atau membahas topik lain.
- Mata uang selain Rupiah dan bahasa selain Indonesia.
- Backup foto nota.
- Memulihkan dengan menggabungkan data lama dan isi backup.

**Usulan tambahan (tidak dikerjakan kecuali Bos meminta)**

- U-1 Ambil foto nota dari galeri.
- U-2 Tampilkan selisih pemasukan dan pengeluaran di dashboard.
- U-3 Kolom cari di daftar transaksi.
- U-4 Kata sandi untuk file backup.
- U-5 Mode gelap.

## 9. Asumsi

### 9a. Sudah dikonfirmasi Bos

1. Pengguna hanya Bos, satu HP, tanpa akun aplikasi. Login Google hanya untuk backup.
2. HP Android, tanpa server, data di HP.
3. Catat manual, dashboard, dan export jalan tanpa internet; scan, chatbot, dan backup butuh internet.
4. Hanya Rupiah tanpa sen; bahasa Indonesia.
5. Transaksi bisa diubah dan dihapus.
6. Hanya notifikasi Livin' yang dibaca.
7. Biometrik memakai bawaan HP.
8. Chatbot menolak topik di luar konteks, tanpa jaminan kebal 100%.
9. Baca notifikasi butuh versi khusus pengembangan dan pengaturan baterai.

### 9b. Baru diusulkan Loly, mohon dicek Bos di PR (merge berarti setuju)

| No | Asumsi | Fitur |
|---|---|---|
| B-1 | Isi e-wallet dan pindah ke rekening sendiri = "Pindah uang", sama seperti tarik tunai | F-01, F-05 |
| B-2 | Biaya transfer atau admin dihitung sebagai pengeluaran, juga pada Pindah uang | F-01 |
| B-3 | Hasil scan diperiksa dulu lalu "Simpan", tidak langsung tersimpan | F-04 |
| B-4 | Scan hanya dari kamera, belum dari galeri | F-04 |
| B-5 | "Ganda" berarti jumlah sama pada tanggal sama | F-04, F-05 |
| B-6 | Daftar kategori bawaan; kategori dihapus membuat transaksinya pindah ke "Lainnya" | F-01 |
| B-7 | Batas isian: nominal sampai 999.999.999.999, keterangan 200, toko 100, kategori 30 karakter; tanggal masa depan ditolak | F-01 |
| B-8 | 5 kali salah PIN ditahan 30 detik; kunci juga aktif setelah aplikasi ditutup penuh | F-03 |
| B-9 | Foto diperkecil ke 1280 piksel, JPEG 70% | F-04 |
| B-10 | API key Gemini diisi sendiri di Pengaturan | F-04, F-08 |
| B-11 | Backup berisi data saja (tanpa foto, PIN, API key), disimpan 7 file, pulihkan mengganti seluruh data | F-06 |
| B-12 | "Otomatis harian" berarti sekali per 24 jam, jam tidak pasti | F-06 |
| B-13 | Notifikasi Kefintrack tidak menampilkan nominal | F-05 |
| B-14 | Teks asli notifikasi dihapus setelah diputuskan; nomor rekening dan referensi tidak disimpan | F-05 |
| B-15 | Riwayat chat tidak disimpan; tanpa periode, chatbot memakai bulan berjalan | F-08 |
| B-16 | Target waktu layar, scan, dan chatbot di bagian 7; aplikasi hanya posisi tegak | Semua |
| B-17 | Tambahan kecil: ganti PIN, peringatan bila baca notifikasi mati, panduan penghemat baterai, peringatan bila backup lebih dari 3 hari | F-03, F-05, F-06 |
| B-18 | Nama panggilan maksimal 20 karakter, tidak boleh kosong | F-02 |
| B-19 | Nama panggilan ikut backup dan dipulihkan | F-02, F-06 |

## 10. Pertanyaan terbuka

Tidak ada. Catatan: screenshot notifikasi Livin' asli adalah prasyarat F-05 (lihat F-05), bukan penghalang untuk F-01 sampai F-04.

## 11. Glosarium

| Istilah | Arti |
|---|---|
| Transaksi | Satu catatan uang: Pemasukan, Pengeluaran, atau Pindah uang. |
| Pemasukan | Uang yang menjadi milik Bos, contoh gaji. |
| Pengeluaran | Uang yang habis dipakai, termasuk biaya transfer atau admin. |
| Pindah uang | Uang berpindah tempat tetapi masih milik Bos: tarik tunai, isi e-wallet, antar rekening sendiri. |
| Nominal | Jumlah uang tanpa biaya. |
| Biaya | Potongan transfer atau admin. |
| Kategori | Kelompok pemasukan atau pengeluaran. |
| Antrean "menunggu dicek" | Daftar transaksi dari notifikasi yang belum disetujui. |
| Nota | Bukti belanja yang difoto. |
| Backup / Pulihkan | Menyalin data ke Google Drive / mengembalikannya ke HP. |
| Report | File Excel atau PDF hasil export. |
