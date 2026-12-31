# Kredit audio hijaiyah

- Dataset: "Pelafalan Huruf Hijaiyah" oleh Reinjin, https://huggingface.co/datasets/Reinjin/Pelafalan_Huruf_Hijaiyah
- Perekam: santri MTs/MA Pondok Tahfidz Yanbu'ul Qur'an Menawan, Kudus (satu pembaca)
- Lisensi: Academic Free License 3.0, https://opensource.org/license/afl-3-0-php
- Perubahan: dipilih satu klip fathah per huruf, dipotong heningnya, volume disamakan, diubah ke WAV mono 22,05 kHz (`scripts/siapkan_audio.py`).

Kasrah dan dhammah (`hijaiyah/kasrah`, `hijaiyah/dhammah`) berasal dari dataset dan pembaca yang sama, dengan pengolahan yang sama.

# Kredit suara Indonesia

Folder `huruf`, `angka`, `tambah`, `suku`, `kata`, dan `kalimat` dibuat oleh komputer (bukan suara orang) dengan Supertonic 3 dari Supertone Inc., suara "F1", https://huggingface.co/Supertone/supertonic-3, lisensi OpenRAIL-M. Lisensi mewajibkan pemberitahuan bahwa suara ini buatan mesin; di game ada di tombol "i" (Tentang). Dibuat dengan `scripts/buat_suara_indonesia.py`.

Folder `puji` dibuat oleh komputer dengan Chatterbox Multilingual dari Resemble AI, lisensi MIT, https://huggingface.co/ResembleAI/chatterbox (versi ONNX: https://huggingface.co/onnx-community/chatterbox-multilingual-ONNX). Suara acuannya suara Supertonic "F1", bukan orang sungguhan. Dibuat dengan `scripts/buat_pujian.py`.
