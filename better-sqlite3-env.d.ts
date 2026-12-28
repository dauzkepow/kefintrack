/**
 * Deklarasi tipe seperlunya untuk `better-sqlite3`, yang hanya dipakai test.
 * Paketnya tidak membawa tipe sendiri; yang ditulis di sini hanya bagian yang dipakai.
 */
declare module 'better-sqlite3' {
  /** Koneksi SQLite di komputer. */
  export default class Database {
    /** Membuka database di `filename`, atau di memori bila `':memory:'`. */
    constructor(filename: string)
    /** Menjalankan satu atau beberapa perintah SQL tanpa hasil. */
    exec(source: string): this
    /** Menjalankan satu perintah PRAGMA. */
    pragma(source: string): unknown
    /** Menutup koneksi; perintah sesudahnya gagal. */
    close(): this
  }
}
