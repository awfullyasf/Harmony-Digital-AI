# Catatan keamanan Harmony Digital AI

## Perubahan pada paket ini
- Endpoint file statis hanya melayani file di `assets/` dan `pages/`; file root seperti `.env`, `app.py`, `README.md`, `Procfile`, dan konfigurasi tidak dilayani.
- Batas ukuran request Flask: 16 KB.
- Validasi tipe JSON dan tipe field untuk endpoint chat dan analisis hoaks.
- Batas karakter pesan chat 2.000; riwayat dibatasi dan divalidasi.
- Rate limit per IP per proses: chat 15/menit, analisis hoaks 8/menit, daftar model 2/menit, health 60/menit.
- Security headers dasar, perlindungan POST API dari origin browser lintas situs, `Cache-Control: no-store` untuk API, dan HSTS saat request HTTPS.
- Error response tidak mengirim traceback atau detail upstream ke browser.
- `.env` sengaja tidak disertakan dalam ZIP. `.env.example` hanya berisi placeholder, bukan API key.

## Sebelum deploy
1. Cabut API key yang nilainya sempat tercantum di `.env.example` pada arsip yang dikirim, lalu buat API key baru di Google AI Studio. Jangan gunakan ulang key yang terpapar.
2. Atur `GEMINI_API_KEY` sebagai Environment Variable di dashboard hosting. Jangan upload `.env`.
3. Pastikan `.env` tidak terlacak Git: `git check-ignore -v .env`.
4. Jika `.env` pernah masuk commit, menghapus file saja tidak menghapusnya dari riwayat Git. Cabut key dan bersihkan riwayat repository bila perlu.
5. Deploy melalui HTTPS dan biarkan `debug` nonaktif.
6. Uji URL `/.env`, `/app.py`, `/.gitignore`, `/render.yaml`, `/Procfile`, dan `/requirements.txt`; semuanya harus 404. Uji juga POST lintas-origin ke `/api/chat` dan `/api/analyze-hoax`; keduanya harus ditolak.
7. Uji endpoint AI dan pastikan API key tidak ada di HTML, JavaScript, respons, atau log.

## Batas perlindungan
Rate limit dalam memori berlaku per proses/instance dan dapat direset saat restart. Ini membantu membatasi spam sederhana, bukan perlindungan DDoS skala besar. Untuk serangan volumetrik, gunakan proteksi jaringan/edge dari penyedia hosting atau CDN. Tidak ada aplikasi yang dapat dijamin kebal 100%.
