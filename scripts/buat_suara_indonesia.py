"""Buat suara Indonesia (A-Z, angka, penjumlahan, kalimat) dengan Supertonic 3, lalu periksa dengan Whisper.
Perlu: pip install supertonic faster-whisper
PERHATIAN: huruf/A, huruf/W, angka/6, tambah/3-3-jawab, dan tambah/4-2-jawab sudah diperbaiki terpisah karena mesin membaca
e pepet (apel, wortel, enam) sebagai "é". Jangan timpa berkas itu.
Trik e pepet: sintesis dengan lang='ro' dan huruf ă, misalnya "Apăl." (dipakai untuk huruf/A). "enam" dibuat utuh dengan lang='ro' dan "Înam." (bukan disambung; sambungan terdengar janggal). Whisper tidak bisa membedakan kedua bunyi e.
Pakai: python scripts/buat_suara_indonesia.py <folder_keluaran> [suara] [folder_model] [saringan_regex]
"""
import sys, re, pathlib, difflib, random
import numpy as np, soundfile as sf
from supertonic import TTS
from faster_whisper import WhisperModel

out = pathlib.Path(sys.argv[1]); suara = sys.argv[2] if len(sys.argv) > 2 else 'F1'
model = sys.argv[3] if len(sys.argv) > 3 else None
saring = re.compile(sys.argv[4] if len(sys.argv) > 4 else '.')

EJA = dict(zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'a bé cé dé é èf gé ha i jé ka èl èm èn o pé ki èr ès té u vé wé èks yé zèt'.split()))
KATA = 'Apel Bola Ceri Domba Es_krim Flamingo Gajah Harimau Ikan Jeruk Kucing Lebah Mobil Nanas Orang_utan Pisang Quran Roti Sapi Topi Ular Voli Wortel Xilofon Yoyo Zebra'.replace('_', ' ')
KATA = re.findall(r'[A-Z][a-z]+(?: [a-z]+)?', KATA)
BIL = 'nol satu dua tiga empat lima enam tujuh delapan sembilan sepuluh'.split()
teks = {}
teks |= {f'angka/{i}': (f'{BIL[i]}.', BIL[i]) for i in range(1, 11)}
for a, b in [(1, 1), (2, 1), (1, 3), (2, 2), (3, 2), (4, 1), (3, 3), (4, 2)]:
    t = f'{BIL[a]} tambah {BIL[b]}'
    teks[f'tambah/{a}-{b}'] = (t + '.', t)
    teks[f'tambah/{a}-{b}-jawab'] = (f'{t}, sama dengan {BIL[a+b]}.', f'{t} sama dengan {BIL[a+b]}')
teks['kalimat/mulai'] = ('Dengarkan, lalu pilih yang benar!',) * 2
teks['kalimat/hebat'] = ('Alhamdulillah, kamu hebat!',) * 2

# Suku kata dan kata untuk kereta kata; sengaja tanpa huruf e supaya tidak rancu antara e pepet dan é.
for k in ['', *'bcdghjklmnprstwyfz']:
    for v in 'aiuo': teks[f'suku/{k}{v}'] = (f'{k}{v}.'.capitalize(), k + v)
for k in ('buku susu guru gigi mata naga bola topi roti kopi foto sofa sapi kuda rusa labu padi nasi '
          'sapu palu dasi pita kado batu baju bumi madu ratu dadu kota biola gurita buaya piano kimono').split():
    teks[f'kata/{k}'] = (f'{k}.'.capitalize(), k)

# Pujian dibuat terpisah dengan scripts/buat_pujian.py supaya intonasinya ceria.
tts = TTS(model_dir=model); gaya = tts.get_voice_style(voice_name=suara)
telinga = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=8)
SR = tts.sample_rate
def bersih(s):
    for i, b in enumerate(BIL): s = re.sub(rf'\b{i}\b', b, s)
    return re.sub(r'[^a-z]', '', s.lower().replace('+', 'tambah').replace('=', 'samadengan'))

def rapikan(x):
    n = SR // 100
    e = np.sqrt([np.mean(x[i:i+n]**2) for i in range(0, len(x)-n, n)]); on = np.where(e > e.max() * .03)[0]
    y = x[max(0, on[0]*n - n*4): (on[-1]+1)*n + n*8].copy()
    y[-n*3:] *= np.linspace(1, 0, n*3)
    return y * min(.11 / np.sqrt(np.mean(y**2)), .95 / np.abs(y).max())

def cocok(harap):
    return lambda d: difflib.SequenceMatcher(None, bersih(harap), bersih(d)).ratio()
def cocok_huruf(h):
    polos = EJA[h].replace('é', 'e').replace('è', 'e')
    def f(d):
        d = bersih(d)
        if not d.startswith('huruf'): return .1
        return 1 if d[5:] in (h.lower(), polos) else .4 if len(d) > 5 else .2
    return f

# Potongan suara: kunci -> (ragam ucapan, penilai). Huruf = "Huruf be" + "Bola", diperiksa terpisah.
bagian, susun = {}, {}
for k in KATA:
    h = k[0]
    if saring.search(f'huruf/{h}'):
        bagian[f'h{h}'] = ([f'Huruf {EJA[h]}.', f'Huruf, {EJA[h]}.', f'Huruf {EJA[h]}!', f'Huruf: {EJA[h]}.'], cocok_huruf(h))
        bagian[f'k{h}'] = ([f'{k}.', f'{k}!', f'{k}.', f'{k}!'], cocok(k))
        susun[f'huruf/{h}'] = [f'h{h}', f'k{h}']
for nama, (ucap, harap) in teks.items():
    if saring.search(nama): bagian[nama] = ([ucap] * 4, cocok(harap)); susun[nama] = [nama]

def sintesis(u):
    w, _ = tts.synthesize(u, voice_style=gaya, lang='id', speed=0.9, total_steps=12)
    return rapikan(np.asarray(w, dtype=np.float32).squeeze())

def dengarkan(klip):
    """Satu jendela 30 detik berisi banyak klip berjeda 0,8 detik; kata dibagi menurut waktunya."""
    pita, batas, t = [np.zeros(8000, np.float32)], [], .5
    for y in klip:
        x = np.interp(np.arange(0, len(y), SR/16000), np.arange(len(y)), y).astype(np.float32)
        batas.append(t + len(x)/16000 + .4); pita += [x, np.zeros(12800, np.float32)]; t += len(x)/16000 + .8
    seg, _ = telinga.transcribe(np.concatenate(pita), language='id', beam_size=2, temperature=0, word_timestamps=True, condition_on_previous_text=False)
    hasil = [''] * len(klip)
    for sg in seg:
        for w in sg.words:
            m = (w.start + w.end) / 2; i = next((i for i, b in enumerate(batas) if m < b), len(klip)-1); hasil[i] += w.word
    return hasil

terbaik = {k: (-1, None, '') for k in bagian}
for putaran in range(4):
    sisa = [k for k in bagian if terbaik[k][0] < .9]
    random.shuffle(sisa)
    for i in range(0, len(sisa), 10):
        grup = sisa[i:i+10]; klip = [sintesis(bagian[k][0][putaran]) for k in grup]
        for k, y, d in zip(grup, klip, dengarkan(klip)):
            n = bagian[k][1](d)
            if n > terbaik[k][0]: terbaik[k] = (n, y, d.strip())
    print(f'putaran {putaran+1}: sisa', [k for k in bagian if terbaik[k][0] < .9], flush=True)

for nama, isi in susun.items():
    y = terbaik[isi[0]][1]
    for k in isi[1:]: y = np.concatenate([y, np.zeros(int(SR*.28), np.float32), terbaik[k][1]])
    p = out / f'{nama}.mp3'; p.parent.mkdir(parents=True, exist_ok=True); sf.write(p, y, SR, format='MP3')
    print(f'{nama:18} {len(y)/SR:.2f}s', [(round(terbaik[k][0], 2), terbaik[k][2]) for k in isi])
