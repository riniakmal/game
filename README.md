# Balap Pintar (prototipe)

Tiga game 3D (balapan, tangkap balon, kereta kata) untuk belajar hijaiyah, huruf A-Z, dan angka. Three.js + Vite, tanpa server; progres tersimpan di perangkat.

    npm install
    npm run dev      # buka alamat yang muncul; alamat "Network" bisa dibuka dari HP di Wi-Fi yang sama
    npm run build    # hasil siap unggah di dist/

Demo: https://riniakmal.github.io/game/ (diperbarui otomatis setiap push ke `main`, lihat `.github/workflows/deploy.yml`)

Kendali: sentuh kiri/tengah/kanan layar, atau tombol panah; di game balon, sentuh balonnya; di kereta, sentuh peti berurutan. Spasi mengulang suara.

- `src/materi.js`: isi pelajaran dan level (tambah topik di sini)
- `src/mobil/`: garasi, mobil dan motor, jelajah Desa Ciburial (`ciburial.js` dunia, `tempat.js`, `peta.js`, `misi.js`, `orang.js`, `suara.js`). Peta dibuat oleh `scripts/ciburial/olah.mjs` dari OpenStreetMap (ODbL) dan Terrain Tiles; kendaraan oleh `scripts/mobil/`
- `src/balapan.js`: panggung 3D dan mesin balap; `src/balon.js`: tangkap balon; `src/kereta.js`: kereta kata; `src/dunia.js`: pemandangan; `src/model.js`: karakter dan mobil
- `src/aplikasi.js`, `scripts/sw.template.js`, `public/manifest.webmanifest`: pasang di HP dan main tanpa internet
- `src/musik.js`: musik latar gubahan sendiri (WebAudio)
- `src/laporan.js`: catatan belajar dan laporan orang tua (tersimpan di browser saja)
- `src/suara.js`: pemutar audio (semua suara dari berkas di `public/audio`); `src/main.js`: layar menu dan alur
- `src/buku.js`: isi buku Belajar Iqro (`scripts/uji_buku.mjs` mengujinya); suaranya dari `scripts/buat_panjang.py` dan `scripts/makhraj/` (potong.py lalu iris.py; ayat: ambil.py, ayat.py, kemenag.py, ayatiris.py, ayatrapi.py)
- `scripts/buat_suara_indonesia.py`, `scripts/buat_pujian.py`, `scripts/siapkan_audio.py`: pembuat berkas suara
- `scripts/uji_petunjuk.mjs`: uji petunjuk tangan, pujian, dan musik
- `scripts/buat_ikon.mjs`: render ikon; `scripts/uji_aplikasi.mjs`: uji pemasangan, luring, dan pembaruan
- `scripts/uji_suara.mjs`: uji suara di Firefox/Chrome
- `scripts/uji.mjs`: bot penguji, `node scripts/uji.mjs http://localhost:5173/ <folder_gambar>`

Sebelum dijual: audio diperiksa ustaz/ustazah, dan izin komersial dikonfirmasi ke pemilik dataset (lihat `public/audio/KREDIT.md`).
