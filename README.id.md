<div align="center">
  <img src="./public/logo_polaris.png" alt="Polaris" width="120"/>

  # Polaris

  **Sistem manajemen belajar personal untuk mahasiswa.**
  Atur materi kuliah, jadwal, dan tugas di ruang kerja pribadi Anda.

  Dibangun dengan Next.js, React, TypeScript, Turso, dan Drizzle ORM.

  [Fitur](#fitur) · [Cara Mulai](#cara-mulai) · [Deployment](#deployment) · [Keamanan](#keamanan)

  [English](./README.md)

</div>

---

## Fitur

- **Materi Kuliah** -- Simpan rangkuman materi per semester dan mata kuliah. Mendukung editor visual (WYSIWYG), editor HTML, dan konten interaktif yang dijalankan secara aman di sandbox terisolasi.
- **Jadwal Kuliah** -- Atur jadwal harian lengkap dengan ruangan dan dosen.
- **To-Do List** -- Kelola tugas dengan tenggat waktu dan prioritas.
- **Catatan Inline** -- Tambahkan catatan pribadi langsung pada paragraf materi yang sedang dibaca.
- **Pencarian Global** -- Cari materi berdasarkan judul, mata kuliah, atau tag.
- **Progress Tracking** -- Tandai materi yang sudah dipelajari.
- **Dark Mode** -- Otomatis mengikuti pengaturan sistem, atau pilih manual.
- **Bilingual** -- Tersedia dalam Bahasa Indonesia dan English.

## Membuat Materi dengan Bantuan AI

Anda tidak perlu menulis HTML secara manual. Cara termudah membuat materi:

1. Buka ChatGPT, Claude, atau AI favorit Anda.
2. Buka file `docs/ai-style-guide-id.md` (atau `docs/ai-style-guide-en.md` untuk bahasa Inggris) di repositori ini, lalu salin isinya sebagai prompt.
3. Upload atau tempelkan materi dari dosen Anda, dan minta AI merangkumnya.
4. Di Polaris, tekan "Buat Materi Baru", pilih mode editor yang diinginkan, dan tempel hasilnya.

Jika materi mengandung rumus matematika dalam format LaTeX, Polaris akan menampilkannya secara otomatis.

## Cara Mulai

### Persyaratan

- Node.js 18 atau lebih baru
- Akun Turso (database, gratis di [turso.tech](https://turso.tech))
- Akun OAuth Google dan/atau GitHub (untuk login)
- Opsional: akun Upstash Redis (untuk rate limiting, gratis di [upstash.com](https://upstash.com))

### Instalasi

1. Clone dan install dependencies:
   ```bash
   git clone https://github.com/nrfalahsa/Polaris.git
   cd polaris
   npm install
   ```

2. Salin file konfigurasi dan isi dengan data Anda:
   ```bash
   cp .env.example .env.local
   ```

   Buka `.env.local` dan isi variabel yang diperlukan. Penjelasan setiap variabel ada di dalam file `.env.example`.

3. Siapkan database:
   ```bash
   npx drizzle-kit push
   ```

4. Jalankan:
   ```bash
   npm run dev
   ```

   Buka `http://localhost:3000` di browser. Saat pertama kali login, Polaris akan otomatis membuat data contoh (materi tutorial, jadwal, dan tugas) untuk membantu Anda mengenal fitur-fitur yang ada.

## Deployment

1. Pastikan semua variabel environment sudah diisi di server hosting Anda (lihat `.env.example` untuk daftar lengkap).

2. Build dan jalankan:
   ```bash
   npm run build
   npm run start
   ```

**Catatan penting untuk production:**
- Atur `SITE_URL` sesuai domain Anda. Variabel ini dipakai untuk OpenGraph dan canonical URL.
- Jika `UPSTASH_REDIS_REST_URL` tidak diisi, rate limiting tidak aktif. Untuk deployment publik, sangat disarankan mengaktifkannya.
- Gunakan `ALLOWED_EMAILS` untuk membatasi siapa saja yang boleh login (berguna untuk penggunaan personal). Kosongkan jika ingin siapa pun bisa mendaftar.

## Testing

```bash
npm run test            # Jalankan semua test
npm run test:watch      # Mode watch (otomatis re-run saat file berubah)
npm run test:coverage   # Laporan coverage
```

## Keamanan

Polaris menerapkan beberapa lapisan keamanan:

- Setiap aksi yang mengubah data memverifikasi identitas pengguna dan hanya mengakses data milik pengguna tersebut.
- Semua input divalidasi sebelum masuk ke database.
- Konten HTML materi disanitasi sebelum ditampilkan.
- Konten interaktif (jika ada) dijalankan dalam iframe terisolasi yang tidak bisa mengakses data aplikasi utama.
- Header keamanan (CSP, X-Frame-Options, dsb.) diterapkan secara otomatis pada setiap request.
- Rate limiting (jika Upstash Redis dikonfigurasi) membatasi 100 request per menit per IP.

## Privasi Data

- Semua data yang Anda buat (materi, jadwal, tugas, catatan) hanya bisa diakses oleh akun Anda sendiri.
- Menghapus akun di halaman Pengaturan akan menghapus seluruh data terkait secara permanen.
- Autentikasi menggunakan Google/GitHub OAuth -- Polaris hanya menyimpan nama, email, dan foto profil dari akun tersebut. Tidak ada password yang disimpan.

## Lisensi

MIT License - see [LICENSE](LICENSE) for details.
