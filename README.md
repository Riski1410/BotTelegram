# Telegram Bot (Rends)
# Rends — Telegram Utility Bot

Ringkasan
--------
Rends adalah bot Telegram berfitur lengkap untuk mengunduh media (Instagram, TikTok, Twitter/X, Facebook, Pinterest), melakukan manipulasi gambar, dan menyediakan serangkaian utilitas (QR, screenshot halaman, shortlink, dll.). Bot ini berfungsi sebagai antarmuka klien yang memanggil REST API backend; logika pengunduhan dan transformasi ditangani oleh API tersebut.

Desain README ini bernuansa profesional, terstruktur, dan mudah dipahami untuk pengembang dan operator.

Fitur Utama
-----------
- Unduh media: Instagram (post/reel/slide), TikTok, Twitter/X, Facebook, Pinterest
- Tools gambar: remove background, remini/enhance, screenshot halaman
- Utility: convert teks ke QR, shortlink, hapus vokal audio
- Sistem caching dan retry untuk ketahanan terhadap gangguan jaringan
- Owner-only tools: panel kontrol dan notifikasi startup

Prasyarat
---------
- Node.js 16+ (disarankan LTS)
- Token bot Telegram (dari BotFather)
- Akses ke REST API backend yang kompatibel (setel `settings.js`)

Instalasi
---------
1. Clone repositori dan masuk direktori proyek:

```bash
git clone <repo-url>
cd <repo-folder>
```

2. Pasang dependensi:

```bash
npm install
```

3. Konfigurasi `settings.js` sesuai lingkungan Anda:

- `apiUrl` — URL REST API backend (contoh: https://api.example.com)
- `apiKey` — API key untuk akses endpoint
- `botToken` — token Telegram dari BotFather
- `ownerUsername` / `ownerId` — (opsional) untuk notifikasi owner

Menjalankan
-----------
Jalankan bot secara lokal:

```bash
npm start
```

Di Windows PowerShell, pastikan jalankan dari folder proyek:

```powershell
cd 'C:\path\to\project'
npm start
```

Contoh Penggunaan
-----------------
- Mengunduh Instagram post:

```text
/ig https://www.instagram.com/p/XXXXXXXXX
```

- Menghasilkan QR dari teks:

```text
/toqr https://example.com
```

Struktur Proyek (Singkat)
------------------------
- `index.js` — entrypoint dan routing command
- `settings.js` — konfigurasi environment
- `features/` — kumpulan modul fitur (downloaders, tools, stalkers, dsb.)
- `utils/` — utilitas seperti `retryFetch`, cache
- `data/` — penyimpanan sederhana (owner.json, users.json)

Kontribusi
----------
Kontribusi diperbolehkan. Silakan buka issue untuk mendiskusikan fitur baru atau perbaikan. Untuk perubahan kode:

1. Fork repositori
2. Buat branch feature: `git checkout -b feature/nama-fitur`
3. Commit perubahan dengan pesan jelas
4. Buka Pull Request dengan deskripsi singkat perubahan

Debug & Troubleshooting
-----------------------
- Pastikan `botToken` valid dan owner telah memulai percakapan dengan bot (jika Anda mengaktifkan notifikasi owner).
- Periksa variabel `apiUrl` dan `apiKey` di `settings.js` jika ada kegagalan panggilan API.
- Log startup dicetak ke console; gunakan itu untuk menelusuri error saat inisialisasi.

Lisensi
-------
Lisensi proyek ini tidak ditentukan di repo. Jika Anda ingin menambahkan lisensi, tambahkan file `LICENSE` dengan lisensi yang diinginkan (mis. MIT).

Kontak
-------
Untuk pertanyaan teknis atau laporan bug, hubungi pemilik repository atau buka issue di GitHub.

Catatan
------
README ini dirancang untuk profesional: ringkas, tanpa emoji, dan mudah diikuti oleh developer atau operator sistem.
