# Standar Koding Kefintrack

Tanggal: 2026-12-26. Penyusun: Miku. Pegangan wajib semua task kode. Ubah hanya lewat branch `dokumen/coding-standard` dan persetujuan Bos.

Acuan: ARCHITECTURE bagian 3, API.md, DESIGN.md, ESLint (`eslint-config-expo`) + Prettier. **[mesin]** = ditolak `npm run lint` atau `npm run build`; sisanya dicek Miku saat tinjauan.

## 1. Penamaan

Nama harus menjelaskan isi, supaya kode bisa dibaca tanpa menebak.

| Hal | Aturan | Contoh |
|---|---|---|
| Variabel, fungsi | `camelCase`, Inggris; fungsi diawali kata kerja | `totalExpense`, `createTransaction` |
| Boolean | diawali `is`, `has`, `can` | `isLocked`, `hasPin` |
| Komponen, tipe | `PascalCase` | `TotalCard`, `TransactionInput` |
| Hook | diawali `use` | `useTransactionForm` |
| Konstanta | `UPPER_SNAKE_CASE` | `MAX_AMOUNT` |
| File | `kebab-case` (nama rute mengikuti expo-router: `[id].tsx`, `_layout.tsx`) | `total-card.tsx` |
| Tabel, kolom | `snake_case`; di TypeScript `camelCase` | `occurred_at` / `occurredAt` |
| Branch | sesuai CLAUDE.md | `task/0-setup-linter` |

Dilarang `x`, `data2`, `temp`. Indeks perulangan pendek (`i`) boleh. Singkatan hanya yang umum (`id`, `db`, `uri`, `PIN`).

## 2. Lapisan dan letak file

Panggilan hanya ke bawah: `app` → `features`/`components` → `services` → `db`. Alasan: tampilan bisa diubah tanpa merusak hitungan uang, dan hitungan bisa dites tanpa HP.

| Folder | Isi | Tidak boleh mengimpor atau memakai [mesin] |
|---|---|---|
| `src/app/` | layar dan navigasi saja | `drizzle-orm`, `expo-sqlite`, `@/db/schema`, `fetch` |
| `src/features/<fitur>/` | hook dan komponen satu fitur, state form | sama dengan `app/` |
| `src/components/` | komponen pakai ulang, hanya lewat props | sama, ditambah `@/services`, `@/features`, `@/db` |
| `src/services/` | aturan bisnis, query, Gemini, Drive, modul native | `react`, `@/app`, `@/features`, `@/components` |
| `src/db/` | skema, klien, seed | `react`, `@/app`, `@/features`, `@/components`, `@/services` |
| `src/lib/` | fungsi murni dan tipe bersama | semua lapisan di atasnya, `react`, `drizzle-orm`, `expo-sqlite`, `fetch` |
| `src/constants/` | teks antarmuka, warna, kategori bawaan, nama model | sama dengan `lib/` |

- **Pengecualian `db`:** service menerima `db` sebagai parameter pertama, jadi `app/` dan `features/` boleh mengimpor `@/db/client` untuk meneruskannya, dan `useLiveQuery` dari `drizzle-orm/expo-sqlite`. Query tetap ditulis di service; service boleh mengembalikan query untuk `useLiveQuery`, lalu hook mengubah errornya menjadi `DB_READ_FAILED`.
- Impor antar folder memakai `@/...`, bukan `../` **[mesin]**. Alasan: `../` bisa lolos dari aturan lapisan.
- Total uang hanya dihitung di service `summary`, supaya Beranda, export, dan chatbot tidak beda angka.
- Test di `__tests__/` mengikuti susunan `src/`, tidak pernah di `src/app/`.

## 3. Fungsi dan komponen

- Satu fungsi satu tugas; acuan di bawah 30 baris. Komponen yang JSX-nya panjang dipecah.
- Parameter maksimal 3; lebih dari itu pakai satu objek.
- Pakai early return, hindari `if` bertingkat.
- Angka dan teks ajaib jadi konstanta. Teks antarmuka di `constants/`.
- Warna hanya lewat kelas token NativeWind. Kalau butuh nilai warna (ikon, SVG), ambil dari `src/constants/colors.js`, satu-satunya tempat kode hex (dipakai juga oleh `tailwind.config.js`) **[mesin]**.
- Tidak ada kode mati, `console.log` **[mesin]**, variabel global yang berubah-ubah, atau efek samping tersembunyi (fungsi `get...` tidak boleh menulis).
- TypeScript `strict`; tanpa `any` **[mesin]**. Data luar bertipe `unknown` sampai divalidasi.

## 4. Efisiensi

- Tidak ada query di dalam perulangan; pakai join atau `inArray`.
- Jumlahkan di SQL (`sum`), jangan memuat semua baris hanya untuk dijumlah.
- Ambil hanya rentang dan kolom yang dipakai. Daftar panjang memakai `FlatList`/`SectionList` dengan `key` dari `id`, bukan `map` di `ScrollView`. Bila perlu paginasi yang belum ada di API.md, ubah API.md lewat PR.
- Kolom yang sering disaring diberi index (`occurred_at`).
- `useMemo`/`useCallback` hanya untuk hitungan berat atau render ulang yang terbukti mengganggu. Jangan menyimpan di state nilai yang bisa dihitung dari state lain.

## 5. Library dan validasi

Hanya yang ada di ARCHITECTURE bagian 1 (beserta dependensi wajibnya). **Library lain harus disetujui Bos.**

| Untuk | Library |
|---|---|
| Aplikasi dan navigasi | Expo SDK 57, `expo-router`, `expo-dev-client` |
| Tampilan | NativeWind 4.2, `tailwindcss` 3.4, `phosphor-react-native`, `react-native-svg`, `expo-linear-gradient`, `expo-font` |
| Data | `expo-sqlite`, `drizzle-orm` 0.45, `drizzle-kit` |
| Kunci | `expo-secure-store`, `expo-crypto`, `expo-local-authentication` |
| Scan | `expo-camera`, `expo-image-manipulator`, `expo-file-system` |
| Backup | `@react-native-google-signin/google-signin`, `expo-background-task` |
| Export | `xlsx` (dari cdn.sheetjs.com), `expo-print`, `expo-sharing` |
| Test | `jest`, `jest-expo`, `@testing-library/react-native`, `better-sqlite3` |
| Lint dan format | `eslint`, `eslint-config-expo`, `prettier`, `eslint-config-prettier` |

Tidak perlu Redux, Axios, atau pustaka validasi.

**Satu pola validasi:** fungsi murni di `lib/validate-<hal>.ts` yang mengembalikan kode error (API.md bagian 2) atau `null`. Form memakainya untuk menampilkan pesan; service memanggilnya lagi dan melempar `AppError`. Alasan: aturan ditulis sekali, dan data tetap aman walau layar lupa mengecek. Jawaban Gemini, isi file backup, dan teks notifikasi juga divalidasi sebelum dipakai.

## 6. Error dan log

- Service melempar `AppError { code, field? }`; layar menampilkan teks dari peta `code → teks` di `constants/`.
- Tidak ada `catch` kosong. Error tak dikenal menjadi `UNKNOWN`. Gagal baca menampilkan "Coba lagi", bukan `Rp0`.
- Log hanya `console.warn`/`console.error` berisi kode error. **Dilarang** mencatat nominal, teks notifikasi, API key, PIN, atau token.
- Operasi banyak langkah dibungkus transaksi database. Panggilan jaringan dibatasi 30 detik.

## 7. Komentar

Bahasa Indonesia. File baru diberi komentar kepala; fungsi, komponen, dan tipe diberi docblock (tujuan, parameter, nilai kembali, efek samping). Komentar di dalam kode menjelaskan **kenapa**.

## 8. Contoh salah dan benar

**Nama dan angka ajaib**
```ts
// Salah
if (x > 999999999999) throw new Error('kebesaran')
// Benar
if (amount > MAX_AMOUNT) throw new AppError('AMOUNT_TOO_LARGE')
```

**Query di layar**
```ts
// Salah (di src/app): layar tahu isi database
const rows = await db.select().from(transactions)
// Benar: layar memanggil hook, hook memanggil service
const { items } = useTransactions(range)
```

**Query dalam perulangan**
```ts
// Salah: satu query per transaksi
for (const item of items) item.category = await getCategory(db, item.categoryId)
// Benar: listTransactions mengambil nama kategori dengan satu join
const items = await listTransactions(db, range)
```

**Early return**
```ts
// Salah
if (input) { if (input.amount > 0) { save(input) } }
// Benar
if (!input || input.amount <= 0) return
save(input)
```

**Error ditelan**
```ts
// Salah: pengguna mengira data tersimpan
try { await createTransaction(db, input) } catch {}
// Benar
try {
  await createTransaction(db, input)
} catch (error) {
  setErrorCode(toErrorCode(error))
}
```

**Komentar**
```ts
// Salah: mengulang kode
// set fee jadi 0
// Benar: menjelaskan alasan
// Pemasukan tidak punya biaya, jadi dipaksa 0 agar tidak terhitung sebagai pengeluaran.
const fee = input.type === 'income' ? 0 : (input.fee ?? 0)
```
