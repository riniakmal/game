"""Ambil klip satu pembaca dari dataset.zip, potong hening, samakan volume.
Pakai: python -I scripts/siapkan_audio.py <dataset.zip> <folder_keluaran> <pembaca> [harakat]
"""
import sys, re, io, zipfile, wave, pathlib
import numpy as np

src, out = sys.argv[1], pathlib.Path(sys.argv[2])
who = sys.argv[3]  # awalan nama berkas di dataset
harakat = sys.argv[4] if len(sys.argv) > 4 else 'fathah'
RATE = 22050

def load(b):
    with wave.open(io.BytesIO(b)) as w:
        assert w.getsampwidth() == 2, 'harus 16-bit'
        x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(float) / 32768
        return x.reshape(-1, w.getnchannels()).mean(1), w.getframerate()

def trim(x, r):
    n = r // 100
    e = np.sqrt(np.array([np.mean(x[i:i+n]**2) for i in range(0, len(x)-n, n)]) + 1e-12)
    noise = np.percentile(e, 10)
    on = np.where(e > max(e.max() * .04, noise * 2.5))[0]
    # Hanya bagian yang menyambung dengan puncak suara; bunyi klik terpisah (>120 ms) dibuang.
    k = int(np.argmin(np.abs(on - e.argmax()))); i = j = k
    while i > 0 and on[i] - on[i-1] <= 12: i -= 1
    while j < len(on)-1 and on[j+1] - on[j] <= 12: j += 1
    on = on[i:j+1]
    a, b = max(0, on[0]*n - r//20), min(len(x), (on[-1]+1)*n + r//12)
    y = x[a:b].copy()
    f = r // 100
    y[:f] *= np.linspace(0, 1, f); y[-f*3:] *= np.linspace(1, 0, f*3)
    return y, 20*np.log10(e.max()/noise), float((np.abs(x) > .99).mean())

def resample(x, r):
    if r == RATE: return x
    n = int(len(x) * RATE / r)
    X = np.fft.rfft(x)[:n//2+1]
    if len(X) < n//2+1: X = np.pad(X, (0, n//2+1-len(X)))
    return np.fft.irfft(X, n) * n / len(x)

best = {}
with zipfile.ZipFile(src) as z:
    for name in z.namelist():
        m = re.search(r'/' + who + r'_(\w+?)_' + harakat + r'(_\d+)?\.wav$', name)
        if not m: continue
        x, r = load(z.read(name))
        y, snr, clip = trim(x, r)
        score = snr - clip * 1000
        if m[1] not in best or score > best[m[1]][0]: best[m[1]] = (score, resample(y, r), snr, clip, r)

out.mkdir(parents=True, exist_ok=True)
for k, (_, y, snr, clip, r) in best.items():
    y = y * min(.12 / np.sqrt(np.mean(y**2)), .95 / np.abs(y).max())
    with wave.open(str(out / f'{k}.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes((y * 32767).astype('<i2').tobytes())
    print(f'{k:6} {len(y)/RATE:.2f}s snr={snr:.0f}dB clip={clip:.4f} src={r}Hz')
print(len(best), 'klip')
