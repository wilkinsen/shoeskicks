# ShoesKicks — Langflow Integration Starter

Paket ini menyediakan contoh website uji dan backend proxy untuk menghubungkan website ShoesKicks ke Langflow Agent secara aman.

## Isi paket

- `api/chat.js`: backend Vercel yang menerima pesan browser dan meneruskannya ke Langflow.
- `js/chatbot.js`: logika widget chat browser.
- `css/chatbot.css`: tampilan widget chat.
- `index.html`: halaman uji integrasi yang dapat dijalankan.
- `.env.example`: contoh environment variables.
- `vercel.json`: konfigurasi fungsi Vercel.
- `.gitignore`: mencegah file rahasia ikut diunggah.

## Persyaratan

- Node.js versi LTS.
- Akun Vercel.
- Langflow yang sedang berjalan.
- Flow KicksBot sudah dapat dijalankan dan memiliki Chat Input, Agent, dan Chat Output.
- Knowledge Toolset sudah dihubungkan ke Tools Agent.
- Language Model sudah dihubungkan ke Agent.

## A. Pengujian lokal dengan Langflow Desktop

1. Ekstrak ZIP.
2. Buka folder hasil ekstrak di VS Code.
3. Salin `.env.example` menjadi `.env.local`.
4. Isi `LANGFLOW_BASE_URL`, `LANGFLOW_FLOW_ID`, dan `LANGFLOW_API_KEY`.
5. Untuk Langflow Desktop pada komputer yang sama, base URL biasanya `http://127.0.0.1:7860`. Gunakan port yang benar-benar ditampilkan Langflow.
6. Buka terminal pada folder project.
7. Jalankan `npm install`.
8. Jalankan `npm run dev`.
9. Buka URL lokal yang ditampilkan Vercel CLI, biasanya `http://localhost:3000`.
10. Buka KicksBot dan kirim pertanyaan uji.

Catatan: backend lokal dapat mengakses Langflow Desktop di komputer yang sama. Website yang berjalan di internet tidak dapat mengakses localhost laptop.

## B. Mendapatkan konfigurasi Langflow

1. Buka Flow KicksBot di Langflow.
2. Buka menu Share / API Access (nama menu dapat berbeda sesuai versi).
3. Pilih contoh API untuk menjalankan Flow.
4. Salin Flow ID.
5. Catat Base URL server Langflow.
6. Siapkan API Key jika autentikasi API diaktifkan.
7. Jangan pernah menaruh API Key di JavaScript browser, HTML, atau repository publik.

Endpoint yang dipanggil backend:
`{LANGFLOW_BASE_URL}/api/v1/run/{LANGFLOW_FLOW_ID}`

Payload yang dikirim:
- `input_value`: pesan pelanggan
- `input_type`: `chat`
- `output_type`: `chat`
- `session_id`: identitas sesi browser (jika tersedia)
- `tweaks`: `{}`

Backend mengirim API Key melalui header `x-api-key` jika variabel tersebut diisi.

## C. Deploy ke Vercel

PENTING: Jangan deploy dengan `LANGFLOW_BASE_URL=http://127.0.0.1:7860` untuk penggunaan publik. Di server Vercel, alamat tersebut menunjuk ke lingkungan Vercel sendiri, bukan laptop.

Untuk produksi:
1. Jalankan/deploy Langflow pada server yang dapat diakses dari internet melalui HTTPS.
2. Pastikan server Langflow mengizinkan koneksi dari backend Vercel dan API endpoint dapat diakses.
3. Push project ini ke GitHub tanpa `.env.local`.
4. Import repository ke Vercel.
5. Di Project Settings → Environment Variables, tambahkan:
   - `LANGFLOW_BASE_URL`
   - `LANGFLOW_FLOW_ID`
   - `LANGFLOW_API_KEY`
   - opsional `LANGFLOW_TIMEOUT_MS`
6. Redeploy project.
7. Tes URL website Vercel.

## D. Mengintegrasikan widget ke website ShoesKicks yang sudah ada

Salin tiga bagian ini ke project website utama:
1. Backend `api/chat.js` ke folder `api/`.
2. File `js/chatbot.js` ke folder `js/`.
3. File `css/chatbot.css` ke folder `css/`.

Lalu:
- Tambahkan `<link rel="stylesheet" href="/css/chatbot.css">` pada bagian `<head>` website utama.
- Salin elemen tombol dan panel chat dari `index.html` sebelum `</body>`.
- Tambahkan `<script src="/js/chatbot.js" defer></script>` sebelum `</body>`.
- Pastikan `vercel.json` website utama tidak menimpa konfigurasi fungsi ini.
- Tambahkan environment variables di Vercel.
- Pastikan tidak ada fungsi `/api/chat` lain yang bentrok.

Jangan mengganti keseluruhan website utama dengan halaman contoh `index.html` jika website utama sudah memiliki halaman dan fitur sendiri. `index.html` dalam paket ini hanya halaman demonstrasi.

## E. Troubleshooting

### 503 — konfigurasi belum lengkap
Periksa environment variables di `.env.local` atau Vercel. Setelah mengubah environment variables Vercel, lakukan redeploy.

### 502 — Langflow gagal memproses
Periksa Base URL, Flow ID, API Key, status Langflow, dan detail error pada terminal/server logs.

### 404 — endpoint tidak ditemukan
Pastikan Base URL adalah alamat dasar Langflow, bukan URL endpoint lengkap. Pastikan Flow ID benar.

### 504 — timeout
Flow terlalu lama merespons. Periksa performa model, koneksi server, dan `LANGFLOW_TIMEOUT_MS`. Batas maksimum Vercel tetap bergantung pada paket dan konfigurasi akun.

### Jawaban tidak dikenali
Struktur respons Langflow dapat berbeda menurut versi dan output Flow. Buka log fungsi, periksa JSON respons Langflow, lalu sesuaikan fungsi `extractText()` di `api/chat.js`. Jangan mencatat API Key atau data sensitif di log.

## F. Keamanan

- Jangan commit `.env.local`.
- Jangan menaruh API Key di browser.
- Jangan menaruh Supabase service role key di browser.
- Terapkan rate limiting dan proteksi spam sebelum membuka chatbot untuk publik.
- Batasi ukuran pesan (sudah dibatasi 4.000 karakter pada backend).
- Tambahkan autentikasi atau pembatasan akses bila endpoint digunakan untuk kebutuhan internal.
- Jangan menganggap session ID sebagai autentikasi pengguna; session ID hanya membantu mengelompokkan percakapan.

## G. Batasan paket ini

Paket ini adalah starter integrasi chatbot, bukan salinan penuh website ShoesKicks, bukan konfigurasi Flow Langflow, dan bukan server Langflow. Halaman `index.html` hanya untuk menguji widget. Katalog, booking, tracking, dan Supabase tetap perlu dipasang dari project website utama.

Vercel deployment trigger.
