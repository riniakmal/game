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
  angin() { desis(5200, 0.5, 0.16, 0, 0.7, 'highpass'); desis(1800, 0.3, 0.08); },
  gosok() { for (let i = 0; i < 5; i++) desis(3200, 0.13, 0.12, i * 0.16, 2, 'bandpass'); },
};
// Watak mesin tiap kendaraan. sil = silinder, tak = 4 atau 2, rpm diam/maks, pipa = panjang pantulan knalpot (detik), redam = peredam saat santai/digas (Hz).
const dasar = { sil: 4, tak: 4, diam: 800, maks: 6000, kasar: 0.2, pipa: 0.0062, gema: 0.5, pulsa: 0.0034, desis: 0.35, redam: [420, 1700], badan: 95, ketuk: 0, nada: 2300, siul: 0, letup: 0, keras: 1.5, lincah: 7, engkol: 0.75, putarStarter: 5.5, motor: 1, gigi: [0, 5, 10, 16, 23], vol: 0.46 };
const WATAK = {
  mpv: { diam: 780, maks: 4000, ketuk: 0.5, siul: 0.02, badan: 85, redam: [380, 1400], engkol: 0.85 },
  super: { sil: 10, diam: 1050, maks: 8600, kasar: 0.12, pipa: 0.0041, gema: 0.62, pulsa: 0.0016, desis: 0.5, redam: [900, 5200], badan: 140, letup: 7, keras: 2.1, lincah: 11, engkol: 0.6, putarStarter: 9, gigi: [0, 13, 22, 31, 40, 50], vol: 0.36 },
  angkot: { diam: 880, maks: 5600, kasar: 0.6, pipa: 0.0048, redam: [650, 2300], badan: 120, desis: 0.55, ketuk: 0.18, nada: 3100, engkol: 1.15, putarStarter: 4.6, lincah: 5, gigi: [0, 4, 8, 13] },
  suv: { diam: 760, maks: 4200, ketuk: 0.4, siul: 0.02, badan: 78, redam: [400, 1700], keras: 1.7 },
  kota: { diam: 780, maks: 6400, kasar: 0.1, pipa: 0.0055, redam: [360, 1900], keras: 1.25, engkol: 0.55, putarStarter: 6.5 },
  jip: { sil: 6, diam: 680, maks: 4600, kasar: 0.45, pipa: 0.0085, gema: 0.58, pulsa: 0.0042, badan: 70, redam: [480, 1900], keras: 2, engkol: 1 },
  pikap: { diam: 800, maks: 4300, kasar: 0.35, ketuk: 0.7, pipa: 0.0074, badan: 82, redam: [420, 1700], engkol: 0.95 },
  truk: { diam: 620, maks: 3000, kasar: 0.3, ketuk: 1.15, nada: 1700, pipa: 0.0105, gema: 0.6, pulsa: 0.0055, badan: 58, redam: [380, 1500], keras: 2, lincah: 4, engkol: 1.15, putarStarter: 3.6, motor: 0.75, gigi: [0, 3, 6, 10, 15], rem: true },
  get pasir() { return this.truk; },
  sedan: { diam: 860, maks: 6600, kasar: 0.3, pipa: 0.0068, gema: 0.6, redam: [560, 2700], keras: 1.8, badan: 105, letup: 2, engkol: 0.9, putarStarter: 4.8 },
  bus: { sil: 6, diam: 560, maks: 2300, kasar: 0.16, ketuk: 0.95, nada: 1450, siul: 0.05, pipa: 0.0125, gema: 0.58, pulsa: 0.006, badan: 50, redam: [340, 1300], keras: 2.1, lincah: 3.2, engkol: 1.3, putarStarter: 3.2, motor: 0.65, gigi: [0, 3, 6, 10, 15], rem: true },
  bebek: { sil: 1, diam: 1450, maks: 8800, kasar: 0.1, pipa: 0.0044, gema: 0.45, pulsa: 0.003, redam: [700, 2600], badan: 150, ketuk: 0.2, nada: 3600, keras: 1.7, engkol: 0.45, putarStarter: 9, motor: 1.7, lincah: 9, gigi: [0, 5, 10, 15] },
  matic: { sil: 1, diam: 1650, maks: 8000, kasar: 0.06, pipa: 0.0036, gema: 0.4, pulsa: 0.0028, redam: [560, 2100], badan: 170, desis: 0.5, keras: 1.6, engkol: 0.4, putarStarter: 10, motor: 1.8, lincah: 8, gigi: null },
  cross: { sil: 1, diam: 1700, maks: 9800, kasar: 0.16, pipa: 0.0052, gema: 0.66, pulsa: 0.0024, redam: [1300, 5200], badan: 165, desis: 0.6, letup: 4, keras: 2.4, engkol: 0.35, putarStarter: 7, motor: 1.6, lincah: 14, gigi: [0, 5, 9, 14, 19], vol: 0.5 },
  balap: { sil: 4, diam: 1400, maks: 13500, kasar: 0.08, pipa: 0.0031, gema: 0.6, pulsa: 0.0011, redam: [1000, 5600], badan: 180, desis: 0.4, letup: 5, keras: 2, engkol: 0.4, putarStarter: 9, motor: 1.6, lincah: 13, gigi: [0, 11, 19, 28, 38], vol: 0.36 },
};
let modul; const muatModul = (c) => (modul ??= c.audioWorklet ? c.audioWorklet.addModule(`${import.meta.env.BASE_URL}mesin.worklet.js`) : Promise.reject(new Error('tanpa AudioWorklet')));
/** Mesin satu kendaraan: hidup() dengan bunyi starter, laju() mengatur gigi dan putaran, mati() dengan bunyi mesin berhenti. */
export class Mesin {
  constructor(id) { this.w = { ...dasar, ...WATAK[id] }; this.gigi = 1; this.jedaGigi = 0; this.nyala = false; }
  async hidup() {
    if (this.nyala) return; this.nyala = true; const c = konteks(); if (!c) return;
    try { await muatModul(c); } catch (e) { modul = null; console.warn('Suara mesin tidak tersedia', e); return; }
    if (!this.nyala || this.buangan) return; if (!this.n) { this.n = new AudioWorkletNode(c, 'suara-mesin', { numberOfInputs: 0, outputChannelCount: [1], processorOptions: this.w }); this.g = c.createGain(); this.g.gain.value = this.w.vol; this.n.connect(this.g).connect(c.destination); } this.n.port.postMessage({ aksi: 'hidup' });
  }
  atur(rpm, gas) { this.n?.port.postMessage({ rpm, gas }); }
  /** v dalam m/s; mengembalikan putaran 0..1. */
  laju(v, gas, dt) {
    const w = this.w, G = w.gigi; let r; v = Math.abs(v); this.jedaGigi = Math.max(0, this.jedaGigi - dt);
    if (!G) r = gas ? Math.min(1, 0.52 + v / 42) : Math.min(0.55, v / 26); // matic: putaran naik dulu, laju menyusul
    else { const m = this.gigi, atas = G[m] ?? 99; if (m < G.length - 1 && v > atas) { this.gigi++; this.jedaGigi = 0.2; } else if (m > 1 && v < G[m - 1] * 0.72) { this.gigi--; this.jedaGigi = 0.12; } const puncak = (G[this.gigi] ?? G.at(-1) * 1.35) * 1.02; r = Math.min(1, v / puncak * 0.86); if (this.gigi === 1 && gas) r = Math.max(r, 0.34); }
    if (this.jedaGigi > 0) gas = 0; this.atur(w.diam + (w.maks - w.diam) * r, gas ? 0.55 + 0.45 * r : 0.05); return r;
  }
  /** Kecilkan mesin selama ada suara orang berbicara. */
  redup(v) { this.g?.gain.setTargetAtTime(this.w.vol * (v ? 0.35 : 1), this.g.context.currentTime, 0.12); }
  mati() { this.nyala = false; this.n?.port.postMessage({ aksi: 'mati' }); }
  buang() { this.mati(); this.buangan = true; const { n } = this; this.n = null; if (n) setTimeout(() => { n.port.postMessage({ aksi: 'buang' }); n.disconnect(); }, 2500); }
}
