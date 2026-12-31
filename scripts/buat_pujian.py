"""Buat pujian yang ekspresif dengan Chatterbox Multilingual (MIT, versi ONNX), bahasa Melayu.
Perlu: pip install onnxruntime tokenizers soundfile numpy supertonic faster-whisper praat-parselmouth
Tahap (dipisah supaya muat di RAM 8 GB):
  python scripts/buat_pujian.py buat  <folder_model> <folder_model_supertonic> <folder_calon> [nama,nama] [benih_awal]
  python scripts/buat_pujian.py nilai <folder_calon>
Suara acuannya suara Supertonic yang dinaikkan nadanya, jadi tidak meniru orang sungguhan.
"""
import sys, pathlib, itertools, json
import numpy as np, soundfile as sf
TEKS = dict(masyaallah='Masya Allah!', pintar='Pintar!', bagus='Bagus!', mantap='Mantap!', luarbiasa='Luar biasa!')
MULAI, HENTI, SR = 6561, 6562, 24000

def buat(model, st, out, pilih='', awal=0):
    import onnxruntime as ort; from tokenizers import Tokenizer
    model, out = pathlib.Path(model), pathlib.Path(out); out.mkdir(parents=True, exist_ok=True)
    acuan = {}
    from supertonic import TTS
    tts = TTS(model_dir=st)
    for nama, v, naik in [('F1', 'F1', 1.14), ('F1tinggi', 'F1', 1.24)]:
        w, _ = tts.synthesize('Wah, hebat sekali! Ayo kita main lagi! Asyik, kamu bisa! Hore, kita menang!', voice_style=tts.get_voice_style(voice_name=v), lang='id', speed=0.9, total_steps=12)
        w = np.asarray(w, np.float32).squeeze(); n = int(len(w) * SR / tts.sample_rate / naik)
        acuan[nama] = np.interp(np.linspace(0, len(w) - 1, n), np.arange(len(w)), w).astype(np.float32)
        sf.write(out / f'_acuan_{nama}.wav', acuan[nama], SR)
    del tts
    o = ort.SessionOptions(); o.intra_op_num_threads = 6
    muat = lambda n: ort.InferenceSession(str(model / 'onnx' / f'{n}.onnx'), o, providers=['CPUExecutionProvider'])
    s = muat('speech_encoder'); kondisi = {v: s.run(None, {'audio_values': w[None]}) for v, w in acuan.items()}; del s
    emb, lm, tok = muat('embed_tokens'), muat('language_model_q4'), Tokenizer.from_file(str(model / 'tokenizer.json'))
    jenis = {i.name: np.float16 if 'float16' in i.type else np.float32 for i in lm.get_inputs() if i.name.startswith('past')}
    hasil = []
    for (nama, teks), v, (gaya, ulang) in itertools.product([x for x in TEKS.items() if not pilih or x[0] in pilih.split(',')], acuan, [(e, int(awal) + i) for i, e in enumerate([1.0, 1.0, 1.1, 1.2, 1.2])]):
        rng = np.random.default_rng(sum(map(ord, nama + v)) + ulang)
        ids = np.array([tok.encode('[ms]' + teks.lower().replace(' ', '[SPACE]')).ids], np.int64)
        pos = np.where(ids >= MULAI, 0, np.arange(ids.shape[1])[None] - 1).astype(np.int64)
        g = np.array([gaya], np.float32); x = np.concatenate([kondisi[v][0], emb.run(None, dict(input_ids=ids, position_ids=pos, exaggeration=g))[0]], 1)
        past = {n: np.zeros((1, 16, 0, 64), d) for n, d in jenis.items()}; panjang = x.shape[1]; keluar = [MULAI]
        for i in range(90):
            l, *baru = lm.run(None, dict(inputs_embeds=x, attention_mask=np.ones((1, panjang), np.int64), **past))
            l = l[0, -1].astype(np.float64); l[MULAI] = -np.inf; l[HENTI + 1:] = -np.inf; u = np.unique(keluar); u = u[u != MULAI]; l[u] = np.where(l[u] < 0, l[u] * 1.2, l[u] / 1.2)
            p = np.exp((l - l.max()) / 0.7); p[p < 0.05] = 0; k = int(rng.choice(len(p), p=p / p.sum())); keluar.append(k)
            if k == HENTI: break
            x = emb.run(None, dict(input_ids=np.array([[k]], np.int64), position_ids=np.array([[i + 1]], np.int64), exaggeration=g))[0]; panjang += 1; past = dict(zip(past, baru))
        if keluar[-1] == HENTI: hasil.append((f'{nama}-{v}-{gaya}-{ulang}', v, keluar[1:-1]))
    print(len(hasil), 'calon selesai', flush=True); del emb, lm
    d = muat('conditional_decoder')
    for n, v, k in hasil:
        w = d.run(None, dict(speech_tokens=np.concatenate([kondisi[v][1], np.array([k], np.int64)], 1), speaker_embeddings=kondisi[v][2], speaker_features=kondisi[v][3]))[0]
        sf.write(out / f'{n}.wav', np.squeeze(w), SR)

def ukur(y, sr):
    """Tinggi nada, rentang nada (semiton), lama: makin tinggi dan lebar makin ceria; suara kaku rentangnya sempit."""
    import parselmouth
    f = parselmouth.Sound(np.concatenate([np.zeros(sr // 10), y, np.zeros(sr // 10)]).astype(float), sr).to_pitch(0.01, 120, 700).selected_array['frequency']; f = f[f > 0]
    if len(f) < 8: return 0, 0
    st = 12 * np.log2(f / 100); return round(float(np.median(f))), round(float(np.percentile(st, 95) - np.percentile(st, 5)), 1)

def rapikan(x, sr):
    n = sr // 100; e = np.sqrt([np.mean(x[i:i + n] ** 2) for i in range(0, len(x) - n, n)]); on = np.where(e > e.max() * .04)[0]
    y = x[max(0, (on[0] - 3) * n):(on[-1] + 8) * n].copy(); y[-3 * n:] *= np.linspace(1, 0, len(y[-3 * n:]))
    return y * min(.13 / np.sqrt(np.mean(y ** 2)), .95 / np.abs(y).max())

def nilai(calon):
    import re, difflib; from faster_whisper import WhisperModel
    t = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=6); polos = lambda s: re.sub(r'[^a-z]', '', s.lower())
    berkas = sorted(p for p in pathlib.Path(calon).glob('*.wav') if not p.name.startswith('_')); klip = {p.stem: rapikan(*sf.read(p)) for p in berkas}
    for i in range(0, len(berkas), 9):
        nama = [p.stem for p in berkas[i:i + 9]]; pita, batas, w = [np.zeros(8000)], [], .5
        for n in nama:
            y = klip[n]; x = np.interp(np.arange(0, len(y), SR / 16000), np.arange(len(y)), y); batas.append(w + len(x) / 16000 + .5); pita += [x, np.zeros(16000)]; w += len(x) / 16000 + 1
        dengar = [''] * len(nama)
        for sg in t.transcribe(np.concatenate(pita).astype(np.float32), language='id', beam_size=2, temperature=0, word_timestamps=True, condition_on_previous_text=False)[0]:
            for k in sg.words: dengar[next((j for j, b in enumerate(batas) if (k.start + k.end) / 2 < b), len(nama) - 1)] += k.word
        for n, d in zip(nama, dengar):
            y = klip[n]; h, r = ukur(y, SR); print(f"{n:22} {len(y) / SR:.2f}s nada {h:3} Hz rentang {r:4} st cocok {difflib.SequenceMatcher(None, polos(TEKS[n.split('-')[0]]), polos(d)).ratio():.2f} {d.strip()}", flush=True)

if __name__ == '__main__': globals()[sys.argv[1]](*sys.argv[2:])
