# Aplikasir — RAJA BUNGA ANGGREK

Aplikasi kasir web statis untuk hosting Vercel dengan Firebase Authentication, Realtime Database, dan Cloud Functions.

## File
- `index.html`, `style.css`, `app.js`: aplikasi frontend.
- `functions/index.js`: endpoint admin untuk membuat akun Member dengan Firebase Admin SDK.
- `database.rules.json`: aturan akses database.
- `rba.jpg`: letakkan logo toko di sini.
- `qris.jpg`: letakkan gambar QRIS resmi toko di sini.

## Persiapan Firebase (wajib)
1. Di Firebase Console proyek `cell-bcba7`, aktifkan Authentication > Sign-in method > Email/Password.
2. Buat akun awal Admin secara manual di Authentication > Users:
   - Email: `admin@raja-bunga.local`
   - Password sementara: `admin123`
3. Salin UID Admin tersebut. Di Realtime Database buat `/users/UID_ADMIN` dengan isi:
   ```json
   {"username":"Admin","name":"Admin","role":"admin","createdAt":1766707200000}
   ```
   Username login tidak membedakan huruf besar/kecil. Segera ganti password sementara setelah login pertama.
4. Deploy aturan database: `firebase deploy --only database`.
5. Deploy Cloud Function: masuk folder `functions`, jalankan `npm install`, lalu dari root jalankan `firebase deploy --only functions`.
6. Pastikan proyek Firebase menggunakan paket Blaze jika diminta untuk Cloud Functions. Perhatikan biaya penggunaan Google Cloud.

## Jalankan lokal
Pasang Firebase CLI (`npm install -g firebase-tools`), login (`firebase login`), lalu dari folder proyek:
`firebase emulators:start --only hosting,database,auth,functions`
Untuk hosting lokal sederhana, `python -m http.server 8080` juga dapat dipakai setelah konfigurasi Firebase dan Function sudah dideploy.

## Deploy ke Vercel
1. Upload folder ini ke repository GitHub.
2. Import repository di Vercel.
3. Framework Preset: Other. Build Command: kosongkan. Output Directory: `.`.
4. Deploy. Vercel hanya meng-host frontend; Firebase tetap menyediakan Auth, database, dan function.
5. Pastikan domain Vercel diizinkan pada Firebase Authentication > Settings > Authorized domains.

## Catatan keamanan & batasan
- Jangan membuat profil Admin lewat browser. Pembuatan Admin pertama dilakukan manual melalui Firebase Console.
- `createMember` memverifikasi role Admin di server; Member tidak dapat memanggilnya.
- QRIS pada versi ini ditampilkan untuk pembayaran manual. Aplikasi belum memverifikasi pembayaran QRIS otomatis dari penyedia pembayaran.
- Penjualan disimpan sebagai transaksi; stok/inventaris otomatis belum diaktifkan karena form produk yang diminta belum memiliki kolom stok.
- Realtime Database Rules harus di-deploy sebelum dipakai. Uji dengan akun Admin dan Member terpisah sebelum digunakan di toko.
- API key Firebase di frontend adalah identifier aplikasi, bukan password admin. Keamanan bergantung pada Rules dan Authentication.
