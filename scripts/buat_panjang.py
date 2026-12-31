"""Buat bacaan panjang (mad, dua ketukan) dari rekaman pendek yang ada: bagian vokal yang stabil diperpanjang (PSOLA),
awal huruf (makhraj) tidak disentuh. Perlu: pip install praat-parselmouth soundfile numpy
Pakai: python scripts/buat_panjang.py
"""
import pathlib, numpy as np, soundfile as sf, parselmouth
from parselmouth.praat import call
A = pathlib.Path(__file__).parent.parent / 'public/audio/hijaiyah'; TAMBAH = .42
for asal, tujuan in (('', 'panjang-a'), ('kasrah', 'panjang-i'), ('dhammah', 'panjang-u')):
    (A / tujuan).mkdir(exist_ok=True)
    for p in sorted((A / asal).glob('*.wav')):
        y, sr = sf.read(p); s = parselmouth.Sound(y.astype(float), sr); f = s.to_pitch(0.005, 75, 500); t = f.xs(); v = t[f.selected_array['frequency'] > 0]
        # vokal = ruas bersuara terakhir; bagian stabilnya = energi masih dekat puncak
        g = np.where(np.diff(v) > .03)[0]; v = v[g[-1] + 1:] if len(g) and v[-1] - v[g[-1] + 1] > .1 else v
        e = np.array([np.sqrt(np.mean(y[max(0, int((x - .01) * sr)):int((x + .01) * sr)] ** 2)) for x in v]); k = np.where(e > e.max() * .5)[0]
        akhir = v[k[-1]] - .015; awal = max(v[k[0]] + .05, akhir - .17)
        if akhir - awal < .05: awal = akhir - .05
        m = call(s, 'To Manipulation', .005, 75, 500); d = call('Create DurationTier', 'd', 0, s.duration); x = 1 + TAMBAH / (akhir - awal)
        for w, n in ((awal - .001, 1), (awal, x), (akhir, x), (akhir + .001, 1)): call(d, 'Add point', w, n)
        call([m, d], 'Replace duration tier'); z = call(m, 'Get resynthesis (overlap-add)').values[0]
        z = z * min(.12 / np.sqrt(np.mean(z ** 2)), .95 / np.abs(z).max()); sf.write(A / tujuan / f'{p.stem}.mp3', z, sr, format='MP3')
        print(f'{tujuan} {p.stem:7} {len(y)/sr:.2f} -> {len(z)/sr:.2f}s inti {awal:.2f}-{akhir:.2f} x{x:.1f}')
