# Harmony Digital + Gemini AI

Website Harmony Digital ini sudah dihubungkan ke Gemini API secara online melalui backend Python Flask. Asisten Harmoni dan fitur Analisis Hoaks menggunakan backend sehingga API key tidak diletakkan di JavaScript browser.

## Kebutuhan
- Python 3.10 atau lebih baru
- Koneksi internet
- Gemini API key dari Google AI Studio: https://aistudio.google.com/app/apikey

## Menjalankan di Windows
1. Ekstrak ZIP dan buka folder `Harmony-Digital-AI` di VS Code.
2. Buka Terminal VS Code.
3. Buat dan aktifkan virtual environment:

   ```powershell
   py -m venv .venv
   .venv\Scripts\activate
   ```

4. Install dependencies:

   ```powershell
   pip install -r requirements.txt
   ```

5. Salin `.env.example` menjadi `.env`, lalu buka `.env` dan ganti nilai `GEMINI_API_KEY` dengan API key milikmu. Jangan bagikan file `.env`.

6. Jalankan server:

   ```powershell
   python app.py
   ```

7. Buka `http://127.0.0.1:5000` di browser. Jangan membuka `index.html` langsung atau memakai Live Server, karena fitur AI memerlukan backend Flask.

## Menjalankan di Linux / macOS

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env dan isi GEMINI_API_KEY
python app.py
```

Buka `http://127.0.0.1:5000`.

## Menggunakan secara online / publik
Untuk bisa diakses orang lain, deploy seluruh project ke hosting yang mendukung Python/Flask, lalu atur environment variable `GEMINI_API_KEY` di dashboard hosting. Hosting statis saja tidak cukup karena endpoint `/api/chat` dan `/api/analyze-hoax` dijalankan oleh backend. Gunakan HTTPS di production.

## Keamanan dan biaya
- Jangan menaruh API key di file JavaScript, HTML, atau repositori publik.
- API key dibaca dari environment variable server.
- Jangan membagikan API key. Jika pernah terlanjur terunggah, cabut dan buat key baru.
- Pemakaian Gemini API mengikuti kuota, batas penggunaan, dan ketentuan Google; biaya/kuota bergantung akun dan model.
- Model default `gemini-2.5-flash`. Jika model tersebut tidak tersedia untuk API key, backend mencoba `gemini-2.5-flash-lite`. Kamu bisa mengatur `GEMINI_MODEL` di file `.env` atau environment hosting.

## Endpoint
- `GET /api/health` — status backend dan konfigurasi AI.
- `POST /api/chat` — chat Asisten Harmoni.
- `POST /api/analyze-hoax` — analisis pola teks dengan metode R-U-L-E.


## Deploy ke Render
1. Push seluruh isi folder ini ke repository GitHub (jangan ikutkan `.env`).
2. Di Render pilih **New > Web Service**, lalu hubungkan repository.
3. Render dapat membaca konfigurasi dari `render.yaml`. Jika mengatur manual:
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `gunicorn app:app`
4. Tambahkan `GEMINI_API_KEY` pada Environment Variables di Render.
5. Deploy. Tes `https://alamat-aplikasi/api/health`, lalu coba chatbot dan Cek Fakta.

Backend memakai `0.0.0.0`, `PORT` dari environment, dan `debug=False` agar sesuai untuk hosting.
