/** Konfigurasi drizzle-kit: membuat file migrasi SQLite dari skema (`npx drizzle-kit generate`). */
import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  dialect: 'sqlite',
  // Driver `expo` membuat drizzle/migrations.js supaya migrasi ikut terbundel ke aplikasi.
  driver: 'expo',
  schema: './src/db/schema.ts',
  out: './drizzle',
})
