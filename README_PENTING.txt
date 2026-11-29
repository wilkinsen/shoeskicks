SHOESKICKS FINAL OPERATIONAL PATCH

FILE PENGGANTI:
- index.html
- js/auth.js
- js/booking.js
- js/history.js (baru)
- history.html (baru)
- css/header-auth-catalog.css (baru)

FILE SQL:
- supabase/fix_branches_hours_storage.sql

JANGAN TIMPA:
- js/supabase.js (mempertahankan Publishable key milikmu)
- js/chatbot.js
- api/chat.js
- .env.local

CARA PASANG:
1. Extract ZIP.
2. Copy index.html ke root project, Replace.
3. Copy folder js dan css ke root project, pilih Merge/Replace.
4. Copy history.html ke root project.
5. Supabase SQL Editor: jalankan isi supabase/fix_branches_hours_storage.sql satu kali.
6. Pastikan login user sudah berhasil.
7. Jalankan npx vercel dev dari folder root project.
8. Buka http://localhost:3000/ dan Ctrl+Shift+R.

PERUBAHAN:
- Kartu layanan tombol Pilih layanan akan memilih treatment di form booking dan scroll ke form.
- Cabang menggunakan alamat persis dari data yang user berikan, tanpa teks placeholder "Isi alamat".
- Jam operasional ditampilkan di form dan pilihan waktu dibatasi:
  Senin-Sabtu 09:00-20:00 WIB
  Minggu 10:00-18:00 WIB
- Booking Saya memiliki halaman history.html. Jika belum ada booking, tampil empty state "Belum ada booking" dengan tombol buat booking; tidak ada kartu booking palsu.
- Bucket shoe-photos dibuat privat beserta policy upload/read per pemilik. Ini memperbaiki Bucket not found setelah SQL dijalankan.
- Jika bucket belum dibuat, booking tetap dapat disimpan tanpa foto dan pesan menjelaskan foto tidak terunggah.
- Menu header: pengunjung melihat Masuk; setelah login diganti Booking Saya dan Keluar.

CATATAN:
404 NOT_FOUND di screenshot bisa muncul jika membuka halaman history.html yang sebelumnya belum ada. Patch ini menambahkan history.html. Jika 404 tetap muncul, cek URL lengkap pada address bar dan pastikan npx vercel dev dijalankan dari root project yang berisi index.html.
