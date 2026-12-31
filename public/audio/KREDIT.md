# Kredit audio hijaiyah

- Dataset: "Pelafalan Huruf Hijaiyah" oleh Reinjin, https://huggingface.co/datasets/Reinjin/Pelafalan_Huruf_Hijaiyah
- Perekam: santri MTs/MA Pondok Tahfidz Yanbu'ul Qur'an Menawan, Kudus (satu pembaca)
- Lisensi: Academic Free License 3.0, https://opensource.org/license/afl-3-0-php
- Perubahan: dipilih satu klip fathah per huruf, dipotong heningnya, volume disamakan, diubah ke WAV mono 22,05 kHz (`scripts/siapkan_audio.py`).

Kasrah dan dhammah (`hijaiyah/kasrah`, `hijaiyah/dhammah`) berasal dari dataset dan pembaca yang sama, dengan pengolahan yang sama.

Bacaan panjang (`hijaiyah/panjang-a`, `panjang-i`, `panjang-u`) dibuat dari rekaman yang sama: bagian vokalnya diperpanjang dengan komputer (`scripts/buat_panjang.py`).

Huruf mati dan tanwin (`hijaiyah/sukun`, `tanwin-u`, `tanwin-i`):

- Dataset: "makharij-huruf" oleh mark-muhammad, https://huggingface.co/datasets/mark-muhammad/makharij-huruf
- Lisensi yang dicantumkan pengunggah: MIT. Nama pembaca tidak disebutkan di sana.
- Perubahan: satu bacaan panjang per huruf dipotong menjadi klip pendek, volume disamakan, diubah ke MP3 24 kHz. Titik potong dan hasilnya diperiksa dengan model rabah2026/wav2vec2-large-xlsr-53-arabic-quran-v_final (CC BY-NC 4.0; hanya alat bantu, tidak ikut di dalam game).

# Kredit ayat (jilid 5 dan 6)

Folder `ayat` dipotong dari bacaan surah 91, 97, 99, 101, 105, dan 106 oleh Atcovi di Wikimedia Commons, karya sendiri, lisensi CC0: https://commons.wikimedia.org/wiki/User:Atcovi

Perubahan: dipotong per ayat atau per frasa, volume disamakan, diubah ke MP3 24 kHz. Teks ayat (`src/ayat.json`) dari Al-Qur'an Kementerian Agama RI melalui https://equran.id, hanya dipotong, tidak diubah; pada potongan frasa, tanda waqaf dan tasydid idgham di huruf pertama dilepas dan akhir ayat diberi tanda ۝.

# Kredit suara Indonesia

Folder `huruf`, `angka`, `tambah`, `suku`, `kata`, dan `kalimat` dibuat oleh komputer (bukan suara orang) dengan Supertonic 3 dari Supertone Inc., suara "F1", https://huggingface.co/Supertone/supertonic-3, lisensi OpenRAIL-M. Lisensi mewajibkan pemberitahuan bahwa suara ini buatan mesin; di game ada di tombol "i" (Tentang). Dibuat dengan `scripts/buat_suara_indonesia.py`.

Folder `puji` dibuat oleh komputer dengan Chatterbox Multilingual dari Resemble AI, lisensi MIT, https://huggingface.co/ResembleAI/chatterbox (versi ONNX: https://huggingface.co/onnx-community/chatterbox-multilingual-ONNX). Suara acuannya suara Supertonic "F1", bukan orang sungguhan. Dibuat dengan `scripts/buat_pujian.py`.

# Mobil 3D

Folder `mobil` (nama mobil dan bagiannya) dibuat dengan cara yang sama: Supertonic 3, suara "F1", lewat `scripts/buat_suara_mobil.py`. Kredit model 3D ada di `public/mobil/KREDIT.txt`.
