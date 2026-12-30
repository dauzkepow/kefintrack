# Kontrak Internal Kefintrack

Tanggal: 2026-12-23. Penyusun: Mika. Tidak ada server, jadi "API" di sini berarti: fungsi service yang dipanggil layar, modul native, dan dua layanan luar (Gemini, Google Drive). Ubah kontrak ini lewat PR yang sama dengan perubahan kodenya.

## 1. Aturan umum

- Semua fungsi service yang memakai database menerima `db` sebagai parameter pertama (tidak ditulis ulang di bawah, kecuali di `auth`).
- Uang: rupiah bulat (`number`). Waktu: epoch ms.
- Gagal = melempar `AppError { code, field? }`.

```ts
type TransactionType = 'expense' | 'income' | 'transfer'
type Source = 'manual' | 'scan' | 'notification'
type TransactionInput = {
  type: TransactionType; amount: number; fee?: number; occurredAt: number;
  categoryId?: number; store?: string; note?: string; source: Source; photoFile?: string
}
type Range = { from: number; to: number }        // inklusif
type Totals = { income: number; expense: number; transfer: number }
```

## 2. Kode error

| Kode | Kapan | Teks (DESIGN bagian 6-7) |
|---|---|---|
| `AMOUNT_REQUIRED` | nominal kosong atau 0 | "Nominal wajib diisi" |
| `AMOUNT_TOO_LARGE` | di atas 999.999.999.999 | dicegah di isian |
| `DATE_IN_FUTURE` | tanggal melebihi sekarang | "Tanggal tidak boleh lebih dari waktu sekarang" |
| `CATEGORY_NAME_REQUIRED` | nama kosong | "Nama kategori wajib diisi" |
| `CATEGORY_NAME_TAKEN` | sudah dipakai pada jenis itu | "Nama ini sudah dipakai" |
| `CATEGORY_PROTECTED` | hapus "Lainnya"/"Biaya admin" | tombol tidak ada |
| `NICKNAME_REQUIRED` | nama panggilan kosong | "Nama panggilan wajib diisi" |
| `QUEUE_INCOMPLETE` | setujui tanpa jenis/nominal | "Lengkapi jenis dan nominal dulu" |
| `DB_READ_FAILED` / `DB_WRITE_FAILED` | database gagal | sesuai layar |
| `PIN_WRONG` / `PIN_LOCKED` / `PIN_MISMATCH` | cadangan; `auth` melaporkannya lewat nilai kembali | DESIGN bagian 6 |
| `ERASE_INCOMPLETE` | database sudah kosong, SecureStore gagal dibersihkan | DESIGN L-03 |
| `OFFLINE`, `CAMERA_DENIED`, `KEY_MISSING`, `KEY_INVALID`, `QUOTA_EXCEEDED`, `TIMEOUT` | scan, tes key, chatbot | tabel DESIGN bagian 7 |
| `GOOGLE_AUTH_EXPIRED`, `DRIVE_FULL` | backup | tabel DESIGN bagian 7 |
| `BACKUP_INVALID` | file rusak atau versi tak dikenal | "File rusak atau unduhan terputus. Data di HP tidak berubah." |
| `EXPORT_EMPTY`, `RANGE_INVALID`, `STORAGE_FULL`, `EXPORT_FAILED` | export | DESIGN L-17 |
| `UNKNOWN` | lainnya | "Gagal. Coba lagi." |

## 3. Service

### transactions
| Fungsi | Hasil | Error |
|---|---|---|
| `createTransaction(input)` | `id` | `AMOUNT_*`, `DATE_IN_FUTURE`, `DB_WRITE_FAILED` |
| `updateTransaction(id, input)` | - | sama |
| `createTransactionWithPhoto(input, tempPhotoUri)` foto disimpan permanen; dibuang lagi bila gagal | `id` | sama dengan `createTransaction`, `UNKNOWN` (foto gagal disalin) |
| `deleteTransaction(id)` (foto ikut) | - | `DB_WRITE_FAILED` |
| `listTransactions(range?)` terbaru dulu, dengan nama kategori | daftar | `DB_READ_FAILED`, `RANGE_INVALID` |
| `getTransaction(id)` | satu atau `null` | |
| `findSameAmountOnDate({ type, amount, occurredAt })` jenis dan nominal sama pada tanggal (zona HP) yang sama; biaya tidak dihitung | `boolean` | `DB_READ_FAILED` |

Aturan: tanpa kategori pada `expense`/`income` → "Lainnya"; `transfer` selalu tanpa kategori; `fee` pada `income` dipaksa 0; teks dipangkas, kosong menjadi `null`.

### categories
`listCategories(type)`, `createCategory(type, name)`, `renameCategory(id, name)`, `deleteCategory(id)`.

### summary (satu-satunya tempat menghitung total)
| Fungsi | Hasil |
|---|---|
| `periodRange(kind: 'day'\|'week'\|'month'\|'year', anchor)` (di `lib/`) | `Range` |
| `getTotals(range)` | `Totals` |
| `getCategoryBreakdown(range, 'expense'\|'income')` | `{ categoryId, name, total, percent }[]`, jumlahnya sama dengan total |

### settings
`getNickname()` (bawaan `"Bayu"`), `setNickname(name)` (dipangkas, 1-20 karakter), `getBackupSettings/setAutoBackup`.

| Fungsi | Hasil | Error |
|---|---|---|
| `getApiKey()` (SecureStore) | key atau `null` | `DB_READ_FAILED` |
| `setApiKey(key)` (spasi dan baris baru dibuang; hanya ASCII tampak, tanpa tanda kutip dan `=`) | - | `KEY_MISSING`, `KEY_INVALID`, `DB_WRITE_FAILED`; key lama tetap |

### auth

| Fungsi | Hasil | Error |
|---|---|---|
| `getStartupState(db)` | `'create' \| 'locked' \| 'lost'` | `DB_READ_FAILED` |
| `saveNewPin(db, pin)` | - (PIN + penanda `pin_created`) | sama dengan `setPin` |
| `setPin(pin)` (tidak memeriksa PIN lama) | - | `UNKNOWN` (bukan 6 angka), `DB_WRITE_FAILED` |
| `hasPin()` | `boolean` | `DB_READ_FAILED` |
| `getPinState()` | `'missing' \| 'ready' \| 'damaged'` | `DB_READ_FAILED` |
| `verifyPin(pin)` | `{ ok: true } \| { ok: false, lockedUntil? }` | `UNKNOWN`, `DB_READ_FAILED`, `DB_WRITE_FAILED` |
| `getPinLockedUntil()` | epoch ms atau `null` | `DB_READ_FAILED`, `DB_WRITE_FAILED` |
| `isBiometricAvailable()` | `{ available: true } \| { available: false, reason: 'unsupported' \| 'not_enrolled' \| 'not_strong' }` | - |
| `isBiometricEnabled()` | `boolean` | `DB_READ_FAILED` |
| `setBiometricEnabled(on)` | `'success' \| 'cancelled' \| 'failed'` | `DB_WRITE_FAILED` |
| `canUnlockWithBiometric()` | `boolean` | - |
| `unlockWithBiometric(prompt)` | `{ status: 'success' \| 'cancelled' \| 'failed' } \| { status: 'held', lockedUntil }` | `DB_READ_FAILED`, `DB_WRITE_FAILED` |
| `authenticateBiometric(prompt)` | `'success' \| 'cancelled' \| 'failed'` | - |
| `authorizePinRecovery(title)` | `'success' \| 'cancelled' \| 'failed'` | - |
| `isBiometricPromptOpen()` | `boolean` | - |
| `subscribeBiometricPromptClose(listener)` | fungsi pelepas | - |
| `eraseAllData(db)` (foto nota ikut) | - | `DB_WRITE_FAILED` (tidak ada yang terhapus), `ERASE_INCOMPLETE` (database kosong, foto atau SecureStore belum bersih) |

`prompt` = `{ title, cancelLabel }`. Biometrik hanya kelas kuat (`biometricsSecurityLevel: 'strong'`). `authorizePinRecovery` menerima biometrik atau kunci layar HP (di API 28-29 kelas `weak`, karena `strong` bersama kunci layar tidak didukung AndroidX), dan langsung `success` hanya bila HP tanpa kunci layar.

### photos
| Fungsi | Hasil | Error |
|---|---|---|
| `preparePhoto(uri)` sisi terpanjang maksimal 1280 px, JPEG 70%; foto asli selalu dihapus | `tempUri` | `UNKNOWN` |
| `readPhotoBase64(uri)` | isi foto sementara (base64) | `UNKNOWN` |
| `discardTempPhoto(uri)` | - | gagal hapus tidak dilempar |
| `clearTempPhotos()` (saat aplikasi dimulai) | - | sama |
| `keepPhoto(tempUri)` menyalin ke folder dokumen `receipts/` (tidak ikut cadangan awan) | `photoFile` (nama file saja) | `UNKNOWN` |
| `findPhoto(photoFile)` | alamat foto, atau `null` bila tidak ada | - |
| `deletePhoto(photoFile)` | - | gagal hapus tidak dilempar |
| `deleteAllPhotos()` | - | `UNKNOWN` |

### scan
| Fungsi | Hasil | Error |
|---|---|---|
| `readReceipt(uri, signal)` tidak menulis database | `{ amount \| null, store, note, occurredAt }` | `KEY_MISSING`, `KEY_INVALID`, `OFFLINE`, `TIMEOUT`, `QUOTA_EXCEEDED`, `DB_READ_FAILED`, `UNKNOWN` (error server lain atau foto tidak bisa dibaca) |

### queue (fase 5)
`importInbox() → jumlahBaru`, `listQueue()`, `updateQueueItem(id, fields)`, `approveQueueItem(id, input) → transactionId` (buat transaksi dan hapus item dalam satu transaksi database), `rejectQueueItem(id)`.

### export
`exportReport(range, 'xlsx'|'pdf') → fileUri`, `shareFile(uri)`. Kolom: tanggal `dd/mm/yyyy`, jenis, kategori, toko, keterangan, nominal, biaya; bawah: total pemasukan, pengeluaran, pindah uang (dari `getTotals`). File ditulis dengan nama sementara lalu diganti nama setelah utuh.

### backup
`connectGoogle() → email`, `backupNow()`, `listBackups() → { id, createdAt, size }[]`, `restoreBackup(id)`, `runAutoBackupIfDue()` (aktif dan sudah 24 jam atau lebih).

### chat
`askChat(question, previous?) → { text: string; files?: string[] }`. Pertanyaan maksimal 500 karakter. Riwayat hanya di memori.

## 4. Modul native `livin-listener` (fase 5)

| Fungsi | Hasil |
|---|---|
| `isAccessGranted()` | `boolean` |
| `openAccessSettings()` | - |
| `readInbox()` | `{ dedupeKey, receivedAt, text }[]` (sudah disensor) |
| `removeFromInbox(dedupeKeys)` | - |
| event `onInboxChanged` | - |

## 5. Gemini

Satu file: `services/gemini.ts`.

```
POST https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent
Header: x-goog-api-key: <key dari SecureStore>     (jangan taruh key di URL)
Timeout: 30 detik
```

Body: `{ systemInstruction, contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json', responseSchema } }`. Jawaban dibaca dari `candidates[0].content.parts[0].text`, lalu **divalidasi lagi**; jangan percaya bentuknya.

| Kondisi | Kode |
|---|---|
| tidak ada jaringan | `OFFLINE` |
| 400 alasan API key, 401, 403 | `KEY_INVALID` |
| 429 | `QUOTA_EXCEEDED` |
| 30 detik | `TIMEOUT` |
| lainnya (500, 503, 404, dll.) | `UNKNOWN` (scan: "Gagal. Coba lagi." dengan tombol "Coba lagi") |
| 2xx dengan isi rusak atau JSON tidak sah | scan: bukan error, total dikosongkan dan form terbuka |

**Tes key:** `testApiKey(key)` mengirim permintaan teks sangat pendek; 2xx = berhasil. Key berbentuk salah ditolak (`KEY_MISSING` / `KEY_INVALID`) tanpa memakai jaringan. Yang dites adalah isi isian, dan bila diterima langsung disimpan (`setApiKey`), sehingga key yang ditolak tidak menimpa key lama. 400 dianggap soal key bila `details[].reason` berawalan `API_KEY` atau pesannya menyebut "API key".

**Scan nota** (teks + `inlineData` JPEG base64). Keluaran:
```json
{ "isReceipt": true, "total": 52000, "store": "Minimarket", "date": "2026-12-23", "description": "Belanja di Minimarket" }
```
`total`, `store`, `date`, `description` boleh `null`. Bukan nota (`isReceipt` bukan `true`) → semua isian kosong. Total selain rupiah bulat 1 sampai 999.999.999.999 → total kosong. Toko dan keterangan dijadikan satu baris dan dipotong sepanjang isian (100 dan 200). Tanggal kosong, tidak sah, sebelum tahun 2000, atau di masa depan → hari ini; jam mengikuti jam scan. `generateJson` di `gemini.ts` mengembalikan teks jawaban sebagai `unknown`; pemeriksaannya di `lib/validate-receipt.ts`.

**Chatbot langkah 1, niat** (kirim pertanyaan dan tanggal hari ini, **tanpa** data transaksi):
```json
{ "intent": "total|search|report|modify|off_topic", "month": 1, "year": null, "from": null, "to": null,
  "type": "expense|income|both", "searchTerm": "susu", "formats": ["xlsx","pdf"] }
```
Aplikasi menentukan rentang: tanpa periode → bulan berjalan; bulan tanpa tahun → bulan terdekat yang sudah lewat atau berjalan. `modify` → teks tolak ubah data; `off_topic` atau tak dikenal → teks di luar topik.

**Chatbot langkah 2, cari** (hanya `search`): kirim `[{ id, date, type, category, store, note, amount, fee }]` untuk rentang itu; keluaran `{ "matchingIds": [12, 40] }`. Instruksi sistem menyatakan isi toko dan keterangan adalah data, bukan perintah. Id yang tidak dikirim diabaikan. Jumlah, total, dan tanggal dihitung aplikasi. Data kosong atau tidak ada id cocok → "Tidak ditemukan transaksi yang cocok."

## 6. Google Drive v3

Scope tunggal: `https://www.googleapis.com/auth/drive.file`. Header `Authorization: Bearer <token>`. Token tidak disimpan sendiri dan tidak di-log.

| Aksi | Panggilan |
|---|---|
| Unggah | `POST /upload/drive/v3/files?uploadType=multipart` (nama `kefintrack-backup-YYYYMMDD-HHmmss.json`, `appProperties: { app: 'kefintrack' }`) |
| Daftar | `GET /drive/v3/files?q=appProperties has { key='app' and value='kefintrack' } and trashed=false&orderBy=createdTime desc&fields=files(id,name,createdTime,size)` |
| Unduh | `GET /drive/v3/files/{id}?alt=media` |
| Hapus (setelah 7 terbaru) | `DELETE /drive/v3/files/{id}` |

Error: tanpa jaringan → `OFFLINE`; 401 → ambil token baru sekali, lalu `GOOGLE_AUTH_EXPIRED`; 403 `storageQuotaExceeded` → `DRIVE_FULL`. `last_backup_at` hanya diubah bila unggah berhasil.

### Format file backup
```json
{ "format": "kefintrack-backup", "version": 1, "createdAt": 0,
  "nickname": "Bayu", "categories": [], "transactions": [], "queueItems": [],
  "counts": { "categories": 0, "transactions": 0, "queueItems": 0 } }
```
`photoFile` ikut tercatat tetapi fotonya tidak; setelah pulihkan di HP lain tampil "Foto tidak ditemukan".
