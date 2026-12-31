// Musik latar gubahan sendiri, dimainkan langsung oleh WebAudio (tanpa berkas, tanpa lisensi pihak lain).
// Riang: marimba dan lonceng memainkan lagu, ukulele di ketukan gantung, bas melompat, tepuk tangan, dan kerincing.
const SKALA = { c: 523.25, d: 587.33, e: 659.25, f: 698.46, g: 783.99, a: 880, b: 987.77, C: 1046.5, D: 1174.66, E: 1318.51 };
const A = 'g.egC.g. a.aCa.f. g.ege.c. d.efd... g.egC.g. a.CDC.a. b.agf.d. c.egC...';
const B = 'C.CCb.a. a.aCa... g.gge.g. b.abg... C.a.f.a. D.b.g.b. E.DCg.C. C..gC...';
const LAGU = [A, B, A].join(' ').replaceAll(' ', '');
const AKOR_A = 'C F C G C F G C', AKOR = [AKOR_A, 'Am F C G F G C C', AKOR_A].join(' ').split(' ');
const ISI = { // bas (akar, kwint) dan tiga senar ukulele
  C: [130.81, 98, 392, 523.25, 659.25], F: [174.61, 130.81, 349.23, 440, 523.25],
  G: [98, 146.83, 392, 493.88, 587.33], Am: [110, 164.81, 440, 523.25, 659.25],
};
const TEMPO = { menu: 0.22, main: 0.19 }; // detik per seperdelapan

function petik(c, out, f, t, lama, vol, tipe = 'sine') {
  const o = c.createOscillator(), g = c.createGain(); o.type = tipe; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
  o.connect(g).connect(out); o.start(t); o.stop(t + lama + 0.02);
}
function gendang(c, out, t) {
  const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.09);
  g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); o.connect(g).connect(out); o.start(t); o.stop(t + 0.18);
}
// Tepuk tangan dan kerincing dihitung sekali di awal, bukan disaring terus-menerus, supaya ringan di HP murah.
const perkusi = new WeakMap();
function siapkanPerkusi(c) {
  const sr = c.sampleRate, buat = (lama, isi) => { const b = c.createBuffer(1, Math.ceil(sr * lama), sr); isi(b.getChannelData(0)); return b; };
  const w = 2 * Math.PI * 1700 / sr, r = 1 - 0.09 * 48000 / sr; // tapis gema di sekitar 1700 Hz
  const hasil = {
    tepuk: buat(0.13, (d) => { let y1 = 0, y2 = 0; for (let i = 0; i < d.length; i++) { const s = i / sr, e = [0, 0.012, 0.024].reduce((x, j) => x + (s >= j ? Math.exp(-(s - j) * 62) : 0), 0); const y = (Math.random() * 2 - 1) * (1 - r) + 2 * r * Math.cos(w) * y1 - r * r * y2; y2 = y1; y1 = y; d[i] = y * e; } }),
    kerincing: buat(0.045, (d) => { let a = 0, b = 0; for (let i = 0; i < d.length; i++) { const x = Math.random() * 2 - 1; d[i] = (x - 2 * a + b) / 4 * Math.exp(-i / sr * 90); b = a; a = x; } }),
  };
  perkusi.set(c, hasil); return hasil;
}
function pukul(c, out, t, nama, vol) {
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = (perkusi.get(c) ?? siapkanPerkusi(c))[nama]; g.gain.value = vol; s.connect(g).connect(out); s.start(t);
}
export function langkahMusik(c, out, i, mulai, mode) {
  const n = LAGU[i % LAGU.length], birama = Math.floor(i / 8) % AKOR.length, [akar, kwint, ...senar] = ISI[AKOR[birama]], k = i % 8, balap = mode === 'main';
  const t = mulai + (k % 2 ? 0.022 : 0); // ketukan gantung sedikit terlambat supaya terasa melompat-lompat
  if (n !== '.') {
    const f = SKALA[n]; petik(c, out, f, t, 0.34, 0.1); petik(c, out, f * 4, t, 0.07, 0.03); petik(c, out, f / 2, t, 0.25, 0.04, 'triangle');
    if (birama >= 16) petik(c, out, f * 2, t, 0.5, 0.022); // putaran terakhir ditemani lonceng
  }
  if (k === 0) petik(c, out, akar, t, 0.26, 0.15, 'triangle'); if (k === 4) petik(c, out, kwint, t, 0.22, 0.13, 'triangle');
  if (k % 4 === 2 || k === 7) senar.forEach((f, j) => petik(c, out, f, t + j * 0.011, 0.15, k === 7 ? 0.018 : 0.032, 'triangle'));
  if (k % 4 === 0 || (balap && k === 3)) gendang(c, out, t);
  if (k % 4 === 2) pukul(c, out, t, 'tepuk', 0.16);
  pukul(c, out, t, 'kerincing', k % 2 ? 0.05 : 0.026); if (balap) pukul(c, out, t + TEMPO.main / 2, 'kerincing', 0.02);
  return TEMPO[mode];
}

let jam = null, langkah = 0, berikut = 0, suasana = 'menu';
export function mainkanMusik(c, out) {
  if (jam || !c) return; berikut = c.currentTime + 0.1;
  jam = setInterval(() => {
    if (c.state !== 'running') return;
    if (berikut < c.currentTime) berikut = c.currentTime + 0.05; // tertinggal (tab sempat tidur)
    while (berikut < c.currentTime + 0.4) berikut += langkahMusik(c, out, langkah++, berikut, suasana);
  }, 120);
}
export function hentikanMusik() { clearInterval(jam); jam = null; }
export function suasanaMusik(s) { if (s !== suasana) { suasana = s; langkah = 0; } }
