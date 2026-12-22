# Panduan Setup Full Admin CMS HIMASTI (Google Apps Script)

Backend CMS ini menggunakan **Google Sheets + Google Apps Script** sehingga gratis, mudah dikelola, dan mendukung seluruh konten website HIMASTI.

## 1. Siapkan Google Spreadsheet & Apps Script
1. Buka [Google Sheets](https://sheets.google.com) dan buat spreadsheet baru (misal: `HIMASTI CMS Database`).
2. Klik menu **Extensions → Apps Script**.
3. Hapus kode bawaan di `Code.gs`, lalu salin seluruh isi file [`apps-script/Code.gs`](Code.gs) ke dalamnya dan klik **Save**.

## 2. Inisialisasi Database Otomatis
1. Pada toolbar Apps Script, pilih fungsi **`setupDatabase`** di dropdown fungsi.
2. Klik **Run**, lalu beri izin akses (*Review permissions → Allow*).
3. Cek Google Sheet Anda — otomatis akan terbentuk 9 sheet lengkap dengan data awal:
   - `settings` (Identitas, Hero, Media, Tentang, Visi, Kontak, Sosmed, Banner DB)
   - `content_items` (Feature Hero, Misi, Nilai Utama, Divisi, Kegiatan Unggulan)
   - `posts` (Publikasi Berita, Artikel, Opini, Prestasi)
   - `members` (Database Anggota & sumber data KTA)
   - `officers` (Struktur Kepengurusan)
   - `alumni` (Database Alumni)
   - `agenda` (Agenda & Kegiatan)
   - `users` (Akun Admin / Operator dengan password ter-hash SHA-256)
   - `sessions` (Token sesi login)

> **Login Default:** `admin` / `admin123` (segera ubah password di menu **Pengguna Admin** pada `cms.html` setelah login pertama!)

## 3. Deploy sebagai Web App
1. Klik **Deploy → New deployment**.
2. Pilih jenis **Web app**.
3. Atur:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
4. Klik **Deploy** dan salin **Web app URL** yang muncul (`https://script.google.com/macros/s/.../exec`).

## 4. Hubungkan ke Website
1. Buka file [`assets/js/api.js`](../assets/js/api.js).
2. Ganti nilai `API_URL` dengan URL Web App hasil deploy Anda.
3. Buka `login.html` → login dengan `admin` / `admin123` → Anda bisa langsung mengelola seluruh konten website lewat **`cms.html`**.

## 5. Endpoint API Utama
| Action | Method | Keterangan |
| --- | --- | --- |
| `health` | GET | Cek status API |
| `public_cms` | GET | Bundle publik (settings, content, posts, agenda, stats) |
| `stats` | GET | Statistik dashboard |
| `login` / `logout` | POST | Autentikasi & sesi token |
| `settings` | GET / POST `&_method=SAVE` | Kelola pengaturan situs |
| `content` | GET / POST `&_method=CREATE/UPDATE/DELETE` | Kelola Misi, Nilai, Divisi, Kegiatan, Feature |
| `posts` | GET / POST `&_method=CREATE/UPDATE/DELETE` | Kelola Berita/Artikel/Opini/Prestasi |
| `members` | GET / GETONE / POST `&_method=CREATE/UPDATE/DELETE` | Kelola Database Anggota |
| `officers` | GET / POST `&_method=CREATE/UPDATE/DELETE` | Kelola Struktur Pengurus |
| `alumni` | GET / POST `&_method=CREATE/UPDATE/DELETE` | Kelola Data Alumni |
| `agenda` | GET / POST `&_method=CREATE/UPDATE/DELETE` | Kelola Agenda |
| `users` | GET / POST `&_method=CREATE/UPDATE/DELETE` | Kelola akun (khusus role `admin`) |
