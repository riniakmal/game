// Suara mobil dibuat langsung di browser: mesin, klakson, pintu, tabrakan.
import { konteks } from '../suara.js';
let derau;
function bising(c) { if (derau?.sampleRate !== c.sampleRate) { derau = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = derau.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(); s.buffer = derau; s.loop = true; return s; }
function desis(f, lama, vol, t = 0, q = 0.8, tipe = 'lowpass') {
  const c = konteks(); if (!c) return; const s = bising(c), l = c.createBiquadFilter(), g = c.createGain(), w = c.currentTime + t; l.type = tipe; l.frequency.setValueAtTime(f, w); l.frequency.exponentialRampToValueAtTime(Math.max(60, f * 0.3), w + lama); l.Q.value = q;
  g.gain.setValueAtTime(vol, w); g.gain.exponentialRampToValueAtTime(0.0001, w + lama); s.connect(l).connect(g).connect(c.destination); s.start(w, Math.random() * 0.4); s.stop(w + lama);
}
function bunyi(f, t, lama, vol = 0.09, tipe = 'sawtooth') {
  const c = konteks(); if (!c) return; const w = c.currentTime + t, g = c.createGain(), l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 2600;
  for (const k of [1, 1.26]) { const o = c.createOscillator(); o.type = tipe; o.frequency.value = f * k; o.connect(g); o.start(w); o.stop(w + lama + 0.03); }
  g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(vol, w + 0.015); g.gain.setValueAtTime(vol, w + lama - 0.02); g.gain.linearRampToValueAtTime(0, w + lama + 0.02); g.connect(l).connect(c.destination);
}
const TELOLET = [[392, 0.14], [523, 0.14], [659, 0.14], [523, 0.14], [659, 0.14], [523, 0.14], [392, 0.3], [0, 0.06], [440, 0.14], [587, 0.14], [698, 0.14], [587, 0.14], [698, 0.14], [587, 0.14], [523, 0.38]];
export const bunyikan = {
  klakson(jenis) { if (jenis === 'telolet') { let t = 0; for (const [f, d] of TELOLET) { if (f) bunyi(f, t, d * 0.92, 0.08, 'square'); t += d; } return t; } if (jenis === 'besar') { bunyi(208, 0, 0.8, 0.13); return 0.8; } if (jenis === 'tetet') { bunyi(523, 0, 0.12); bunyi(523, 0.18, 0.12); return 0.3; } bunyi(415, 0, 0.16); bunyi(415, 0.24, 0.3); return 0.6; },
  buka() { desis(900, 0.09, 0.22); desis(2600, 0.05, 0.1, 0.02); },
  tutup() { desis(260, 0.2, 0.7); desis(1500, 0.05, 0.16); },
  geser() { desis(1400, 0.55, 0.1, 0, 2, 'bandpass'); },
  klik() { desis(4200, 0.03, 0.16, 0, 1, 'highpass'); },
  kaca() { bunyi(150, 0, 0.55, 0.035, 'triangle'); },
  putar() { for (let i = 0; i < 9; i++) desis(3000, 0.025, 0.12, i * i * 0.012 + i * 0.03, 1, 'highpass'); },
  tabrak(k) { desis(500 + 500 * k, 0.28 + 0.3 * k, 0.25 + 0.6 * k); desis(3500, 0.16, 0.2 * k, 0.02); },
  krucil() { desis(1300, 0.12, 0.2); },
  isi() { for (let i = 0; i < 4; i++) desis(420 + (i % 2) * 160, 0.14, 0.22, i * 0.12, 3, 'bandpass'); },
  gosok() { for (let i = 0; i < 5; i++) desis(3200, 0.13, 0.12, i * 0.16, 2, 'bandpass'); },
};
/** Mesin yang nadanya mengikuti putaran. */
export class Mesin {
  constructor(berat = 1) { this.berat = berat; }
  hidup() {
    if (this.g) return; const c = konteks(); if (!c) return; this.c = c; this.g = c.createGain(); this.g.gain.value = 0; this.l = c.createBiquadFilter(); this.l.type = 'lowpass'; this.l.frequency.value = 420; this.l.Q.value = 1.4; this.o = [[1, 'sawtooth', 0.5], [0.5, 'square', 0.32], [2.01, 'triangle', 0.2]].map(([k, t, v]) => { const o = c.createOscillator(), g = c.createGain(); o.type = t; g.gain.value = v; o.connect(g).connect(this.l); o.start(); return { o, k }; });
    this.l.connect(this.g).connect(c.destination); this.atur(0, 0); desis(320, 0.7, 0.28);
  }
  /** putaran 0..1, gas 0..1 */
  atur(putaran, gas) { if (!this.g) return; const t = this.c.currentTime, f = (46 + putaran * 135) / this.berat; for (const { o, k } of this.o) o.frequency.setTargetAtTime(f * k, t, 0.06); this.l.frequency.setTargetAtTime(330 + putaran * 1100 + gas * 500, t, 0.08); this.g.gain.setTargetAtTime(0.045 + gas * 0.04 + putaran * 0.015, t, 0.08); }
  mati() { if (!this.g) return; const { g, o, c } = this; g.gain.setTargetAtTime(0, c.currentTime, 0.1); o.forEach((x) => x.o.stop(c.currentTime + 0.5)); this.g = null; }
  get nyala() { return !!this.g; }
}
