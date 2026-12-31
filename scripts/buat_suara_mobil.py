"""Suara nama mobil dan bagiannya (Supertonic 3, suara F1), diperiksa Whisper dan forman.
Kata ber-e pepet disintesis utuh dengan lang='ro' dan huruf ă. Whisper tidak bisa membedakan e pepet dan é, jadi F2 suku ber-e ikut dicetak.
Pakai: python scripts/buat_suara_mobil.py <folder_keluaran> [folder_model]
"""
import sys, re, pathlib, difflib, subprocess
import numpy as np, soundfile as sf, parselmouth
from supertonic import TTS
from faster_whisper import WhisperModel
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
# nama berkas: (tulisan untuk mesin, bahasa, harapan Whisper, bunyi e: 'pepet' / 'é' / None)
D = {
 'mobil-keluarga': ('Mobil kăluarga.', 'ro', 'mobil keluarga', 'pepet'), 'mobil-sport': ('Mobil sport.', 'id', 'mobil sport', None), 'angkot': ('Angkot.', 'id', 'angkot', None), 'mobil-petualang': ('Mobil pătualang.', 'ro', 'mobil petualang', 'pepet'),
 'mobil-kota': ('Mobil kota.', 'id', 'mobil kota', None), 'mobil-jip': ('Mobil jip.', 'id', 'mobil jip', None), 'mobil-pikap': ('Mobil pikap.', 'id', 'mobil pikap', None), 'truk': ('Truk.', 'id', 'truk', None), 'mobil-sedan': ('Mobil sédan.', 'id', 'mobil sedan', 'é'), 'bus': ('Bus tèlolèt.', 'id', 'bus telolet', 'é'),
 'pintu': ('Pintu.', 'id', 'pintu', None), 'kap-mesin': ('Kap mésin.', 'id', 'kap mesin', 'é'), 'bagasi': ('Bagasi.', 'id', 'bagasi', None), 'roda': ('Roda.', 'id', 'roda', None), 'setir': ('Sătir.', 'ro', 'setir', 'pepet'), 'lampu': ('Lampu.', 'id', 'lampu', None), 'kursi': ('Kursi.', 'id', 'kursi', None), 'kaca': ('Kaca.', 'id', 'kaca', None),
 'isi-bensin': ('Ayo, isi bénsin!', 'id', 'ayo isi bensin', 'é'), 'bensin-penuh': ('Alhamdulillah, bénsinnya sudah diisi!', 'id', 'alhamdulillah bensinnya sudah diisi', 'é'),
 'dasbor': ('Dasbor.', 'id', 'dasbor', None), 'mesin': ('Mésin.', 'id', 'mesin', 'é'), 'klakson': ('Klakson.', 'id', 'klakson', None), 'pelat-nomor': ('Pălat nomor.', 'ro', 'pelat nomor', 'pepet'), 'badan-mobil': ('Badan mobil.', 'id', 'badan mobil', None),
}
tts = TTS(model_dir=sys.argv[2] if len(sys.argv) > 2 else None); gaya = tts.get_voice_style(voice_name='F1'); SR = tts.sample_rate
telinga = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=8); bersih = lambda s: re.sub(r'[^a-z]', '', s.lower())
def rapikan(x):
    n = SR // 100; e = np.sqrt([np.mean(x[i:i+n]**2) for i in range(0, len(x)-n, n)]); on = np.where(e > e.max() * .03)[0]
    y = x[max(0, on[0]*n - n*4): (on[-1]+1)*n + n*8].copy(); y[-n*3:] *= np.linspace(1, 0, n*3); return y * min(.11 / np.sqrt(np.mean(y**2)), .95 / np.abs(y).max())
def jejak(y):
    """F2 (Hz) di 14 titik bersuara, untuk melihat suku ber-e: pepet sekitar 1500, é di atas 2000."""
    s = parselmouth.Sound(y.astype('float64'), SR); f = s.to_formant_burg(maximum_formant=5500); p = s.to_pitch(); h = []
    for q in np.linspace(.04, .96, 24) * s.duration:
        v = f.get_value_at_time(2, q); h.append(str(int(v)) if p.get_value_at_time(q) > 0 and v == v else '.')
    return ' '.join(h)
def dengar(klip):
    """Beberapa klip dalam satu jendela 30 detik; kata dibagi menurut waktunya."""
    pita, batas, t = [np.zeros(8000, np.float32)], [], .5
    for y in klip: x = np.interp(np.arange(0, len(y), SR/16000), np.arange(len(y)), y).astype(np.float32); batas.append(t + len(x)/16000 + .4); pita += [x, np.zeros(12800, np.float32)]; t += len(x)/16000 + .8
    seg, _ = telinga.transcribe(np.concatenate(pita), language='id', beam_size=2, temperature=0, word_timestamps=True, condition_on_previous_text=False); h = [''] * len(klip)
    for sg in seg:
        for w in sg.words: m = (w.start + w.end) / 2; h[next((i for i, b in enumerate(batas) if m < b), len(klip)-1)] += w.word
    return h
pilih = sys.argv[3].split(',') if len(sys.argv) > 3 else list(D); baik = {n: (-1, None, '') for n in pilih}
for k in range(4):
    sisa = [n for n in pilih if baik[n][0] < .92]
    for i in range(0, len(sisa), 9):
        g = sisa[i:i+9]; klip = [rapikan(np.asarray(tts.synthesize(D[n][0], voice_style=gaya, lang=D[n][1], total_steps=12, speed=.9)[0], np.float32).squeeze()) for n in g]
        for n, y, d in zip(g, klip, dengar(klip)):
            v = difflib.SequenceMatcher(None, bersih(D[n][2]), bersih(d)).ratio()
            if v > baik[n][0]: baik[n] = (v, y, d.strip())
for n in pilih:
    v, y, d = baik[n]; sf.write(out / f'{n}.mp3', y, SR, format='MP3'); print(f'{n:16} {len(y)/SR:.2f}s {v:.2f} {d!r}', f'[{D[n][3]}] {jejak(y)}' if D[n][3] else '', flush=True)
