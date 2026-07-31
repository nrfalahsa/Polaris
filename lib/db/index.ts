import { drizzle } from "drizzle-orm/libsql"
import { createClient } from "@libsql/client"
import * as schema from "./schema"

// Memastikan koneksi tidak bocor pada mode serverless
const client = createClient({
  url: process.env.TURSO_DATABASE_URL!,
  authToken: process.env.TURSO_AUTH_TOKEN,
})

// Skema ini bergantung pada `onDelete: "cascade"` (lihat schema.ts) agar
// deleteAccount() membersihkan semua data terkait user. SQLite/libSQL TIDAK
// menegakkan foreign key sama sekali kecuali PRAGMA foreign_keys diaktifkan
// di setiap koneksi — ini biasanya aktif secara default untuk @libsql/client,
// tapi diset eksplisit di sini supaya cascade delete tidak diam-diam berhenti
// bekerja kalau perilaku default driver berubah, tanpa harus mengandalkan
// asumsi. `.catch()` sengaja tidak melempar: kalau statement ini gagal
// (mis. dialek/versi server yang tidak mendukungnya), aplikasi tetap harus
// bisa berjalan — kegagalan diam di sini lebih baik daripada seluruh app
// tidak bisa start hanya karena satu PRAGMA.
client.execute("PRAGMA foreign_keys = ON").catch((err) => {
  console.error("[db] Failed to enable PRAGMA foreign_keys:", err)
})

export const db = drizzle(client, { schema })
