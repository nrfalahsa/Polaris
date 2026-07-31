# Panduan Membuat Rangkuman Materi — Polaris LMS

## 1. Tujuan Dokumen

Dokumen ini ditujukan untuk **AI assistant** (ChatGPT, Claude, dll.) yang akan men-generate konten materi kuliah berformat HTML. Ikuti semua aturan di sini agar hasilnya kompatibel dengan sistem Editor Polaris dan siap di-*paste* ke dalam aplikasi tanpa perlu diedit manual.

---

## 2. Struktur Output (WAJIB)

**TIDAK PERLU** membuat *frontmatter* atau blok metadata (seperti `title` atau `tags`) di bagian atas dokumen. Hasilkan langsung konten materinya saja.

Polaris mendukung **Dua Mode Input**: **HTML** dan **Markdown**. Pengguna akan memberi tahu Anda format mana yang mereka inginkan.

### Jika Diminta Format HTML (Rekomendasi untuk Tampilan Kaya):
Hasilkan murni konten HTML yang langsung dibungkus dalam wrapper:

```html
<div class="materi-content">
  <!-- Isi rangkuman materi di sini -->
  <h2>Konsep Dasar</h2>
  <p>...</p>
</div>
```

### Jika Diminta Format Markdown (Cepat & Ringkas):
Hasilkan teks Markdown murni (tanpa wrapper div). Sistem Polaris akan mem-parsingnya secara otomatis. Gunakan sintaks Markdown standar (`##` untuk H2, `###` untuk H3, `**` untuk tebal, dll). Rumus LaTeX tetap didukung penuh dalam mode ini.

---

## 3. Aturan CSS Scoping & Styling (PENTING UNTUK TEKS BIASA)

**Catatan Khusus**: Aturan di bawah ini **HANYA BERLAKU** untuk konten teks bacaan biasa. Jika Anda sedang membuat kode untuk **Aplikasi Interaktif / Simulasi (polaris-viz)**, Anda **BEBAS 100%** menggunakan styling apapun (termasuk inline style, background, animasi, dll) karena aplikasi tersebut akan diisolasi sepenuhnya di dalam Iframe.

Semua konten materi teks biasa dirender di dalam Editor dan Dashboard Polaris. Untuk mencegah style bocor:

### WAJIB:
- Bungkus seluruh konten dalam `<div class="materi-content">...</div>`
- Jika menambahkan `<style>` custom, **SEMUA selector harus diawali** `.materi-content` atau menggunakan class yang sudah disediakan di `materi-base.css`.

### DILARANG:
- ❌ **DILARANG KERAS** menggunakan inline style untuk mengatur lebar atau posisi krusial (misal: `style="width: 80%"`, `style="left: 20%"`). Markdown renderer/sanitizer Polaris sering kali menghapus atribut inline `style="..."` demi keamanan. Selalu buat *utility class* di dalam `<style>` (misal: `.w-80 { width: 80%; }`, `.l-20 { left: 20%; }`) dan panggil class tersebut pada elemen.
- ❌ Jangan gunakan selector tag bare pada blok style custom (misal `h1 { }`, `p { }`).
- ❌ Jangan gunakan `!important` kecuali benar-benar perlu.
- ❌ Jangan override CSS variables global (`--bg-page`, `--text-primary`, dll.).
- ❌ **DILARANG KERAS** menambahkan `background-color`, `padding`, atau `border-radius` pada class `.materi-content`. Polaris sudah otomatis menempatkan materi di dalam sebuah "Card" (*wrapper*) yang memiliki *padding* dan merespons Dark Mode.
- ❌ Jangan set `color` teks utama secara manual (biarkan menuruni warna dari sistem agar mendukung Dark Mode).
- ❌ Jangan gunakan satuan absolut seperti `rem` atau `px` untuk mengatur `font-size` dalam `<style>` custom. **SELALU gunakan satuan relatif `em` atau `%`**.

### BOLEH:
- ✅ Gunakan class dari `materi-base.css` (lihat daftar di bawah).
- ✅ Tambahkan `<style>` scoped jika perlu, contoh:
  ```html
  <style>
  .materi-content .custom-class { color: red; }
  </style>
  ```

---

## 4. Komponen / Class Bawaan (Siap Pakai)

Berikut class yang tersedia dan siap pakai. Semua sudah di-style secara konsisten dengan desain Polaris.

### 4.1 Box Definisi
```html
<div class="definisi">
  <h3>Definisi Limit</h3>
  <p>Limit dari fungsi f(x) saat x mendekati a adalah L...</p>
</div>
```

### 4.2 Box Contoh Soal
```html
<div class="contoh">
  <h3>Contoh Soal</h3>
  <p>Tentukan turunan dari f(x) = 3x² - 2x + 1</p>
  <p><strong>Penyelesaian:</strong></p>
  <p>f'(x) = 6x - 2</p>
</div>
```

### 4.3 Box Catatan Penting
```html
<div class="catatan">
  <h3>Catatan Penting</h3>
  <p>Hati-hati: pembagian dengan nol tidak terdefinisi.</p>
</div>
```

### 4.4 Box Rumus
```html
<div class="rumus">
  <h3>Rumus Utama</h3>
  $$E = mc^2$$
</div>
```

### 4.5 Tabel & Elemen Lain
- Gunakan tag standar `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<td>`, `<th>`.
- Gunakan `<blockquote>` untuk kutipan.
- Gunakan `<mark>` untuk teks yang di-highlight kuning.

---

## 5. Struktur Heading, Daftar Isi, & Catatan Margin

**PENTING**: Anda **TIDAK PERLU** membuat daftar isi secara manual (seperti link anchor `#judul`). Sistem Polaris secara otomatis akan mengekstrak semua elemen `<h2>` dan `<h3>` menjadi **Daftar Isi interaktif**.

Aturan penggunaan heading:
- **H2** — Sub-topik utama (akan masuk ke Daftar Isi sebagai level 1). Jangan gunakan H1 (karena H1 dipakai oleh Judul Materi di sistem).
- **H3** — Sub-sub-topik (akan masuk ke Daftar Isi sebagai level 2 bersarang).
- **H4–H6** — Sub-topik minor (TIDAK akan masuk ke Daftar Isi otomatis).

```html
<h2>Sifat-Sifat Limit</h2>       <!-- Sub-topik, masuk TOC -->
<h3>Sifat Penjumlahan</h3>       <!-- Detail, masuk TOC -->
```

---

## 6. Aturan Rumus Matematika (WAJIB — MathJax)

Banyak materi mengandung rumus matematika. **SEMUA rumus HARUS ditulis dalam notasi LaTeX**.

### Delimiter yang Digunakan:

| Jenis | Delimiter | Contoh |
|-------|-----------|--------|
| Inline | `\( ... \)` atau `$ ... $` | Turunan \(f'(x) = 2x\) |
| Display/Block | `\[ ... \]` atau `$$ ... $$` | `$$\int_0^1 x^2\,dx = \frac{1}{3}$$` |

### ❌ JANGAN lakukan ini:
- Jangan tulis `x^2` atau `x²` sebagai teks biasa — tulis `\(x^2\)`

### ✅ LAKUKAN ini:
- Rumus inline: `Diketahui \(f(x) = x^2 + 3x\), maka...`
- Rumus block/display:
  ```html
  $$\lim_{x \to 0} \frac{\sin x}{x} = 1$$
  ```

---

## 7. Aplikasi Interaktif & Simulasi (Interactive Sandbox)

Polaris mendukung pembuatan simulasi interaktif (Canvas, WebGL, UI khusus) yang dirender di dalam Iframe terisolasi dengan kontrol "Fullscreen" dan "Buka di Tab Baru".

**PENTING**: Di dalam blok kode `polaris-viz`, Anda memiliki **KEBEBASAN MUTLAK**. Aturan larangan styling CSS pada Bagian 3 tidak berlaku di sini. Anda bebas menggunakan tag `<style>`, inline style, Javascript murni, atau bahkan CDN eksternal (seperti Tailwind/Bootstrap/D3.js). Sistem Iframe akan melindunginya agar tidak merusak halaman utama Polaris.

### Jika diminta membuat Simulasi Interaktif Penuh (Full App):
Keluarkan seluruh kode HTML (termasuk `<style>` dan `<script>`) lengkap, lalu tambahkan class `polaris-viz` pada elemen terluar pembungkus aplikasi (atau `<body>`). Polaris akan otomatis mendeteksinya sebagai aplikasi interaktif dan merendernya dalam Iframe mode penuh.

### Jika diminta menyisipkan Simulasi di TENGAH teks Markdown:
Jika pengguna menggunakan format Markdown, Anda dapat menyisipkan aplikasi HTML interaktif di tengah-tengah teks menggunakan blok kode Markdown dengan bahasa `html polaris-viz`:

````markdown
Berikut adalah simulasi gerak peluru:

```html polaris-viz
<!DOCTYPE html>
<html>
<head>
  <style> body { margin: 0; background: #fff; } canvas { border: 1px solid #ccc; } </style>
</head>
<body>
  <canvas id="sim" width="400" height="300"></canvas>
  <script>
    // Logika animasi Javascript...
  </script>
</body>
</html>
```
````
Sistem akan menyulap blok kode tersebut menjadi kotak simulasi yang hidup!

---

## 8. Checklist Sebelum Submit Rangkuman ke Pengguna

Sebelum memberikan hasil ke pengguna, AI harus memastikan:

- [ ] Konten TIDAK memiliki comment block metadata (Judul, Tags) di atas.
- [ ] Seluruh konten dibungkus dalam `<div class="materi-content">...</div>` (kecuali Full App).
- [ ] Tidak ada H1 di dalam konten teks (mulai dari H2).
- [ ] Tidak ada Daftar Isi manual menggunakan anchor link.
- [ ] Tidak ada atribut `background-color`, `padding` global di `.materi-content`.
- [ ] Rumus matematika sudah dalam format LaTeX (`\(...\)` atau `$$...$$`).
- [ ] Simulasi interaktif disisipkan menggunakan class `polaris-viz` atau blok kode ```html polaris-viz.
- [ ] Tidak ada penggunaan inline style (`style="..."`) untuk layout krusial teks biasa.
