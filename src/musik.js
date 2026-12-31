// Musik latar gubahan sendiri, dimainkan langsung oleh WebAudio (tanpa berkas, tanpa lisensi pihak lain).
// Nada pentatonik supaya selalu enak bertumpuk; ditabuh pola rebana ringan.
const NADA = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99]; // do re mi sol la do' re' mi' sol'
const A = '0.2.3.2. 4.3.2... 3.4.5.4. 3.2.1...', A2 = '0.2.3.2. 4.3.5... 4.3.2.1. 0.......';
const B = '5.5.4.3. 4.4.3... 3.3.2.1. 2.3.4...', B2 = '5.7.6.5. 4.5.4.3. 2.3.2.1. 0.......';
const LAGU = [A, A2, B, B2, A, A2].join(' ').replaceAll(' ', '');
const AKOR = [[130.81, 196], [110, 164.81], [174.61, 261.63], [196, 293.66], [130.81, 196], [110, 164.81], [196, 293.66], [130.81, 196]];
const TEMPO = { menu: 0.27, main: 0.2 }; // detik per seperdelapan

function petik(c, out, f, t, lama, vol, tipe = 'triangle') {
  const o = c.createOscillator(), g = c.createGain(); o.type = tipe; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
  o.connect(g).connect(out); o.start(t); o.stop(t + lama + 0.02);
}
function tabuh(c, out, t, dum) {
  const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(dum ? 150 : 520, t); o.frequency.exponentialRampToValueAtTime(dum ? 62 : 300, t + 0.09);
  g.gain.setValueAtTime(dum ? 0.16 : 0.035, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (dum ? 0.2 : 0.06)); o.connect(g).connect(out); o.start(t); o.stop(t + 0.22);
}
export function langkahMusik(c, out, i, t, mode) {
  const n = LAGU[i % LAGU.length], akor = AKOR[Math.floor(i / 8) % AKOR.length], k = i % 8;
  if (n !== '.') { const f = NADA[+n]; petik(c, out, f, t, 0.55, 0.1); petik(c, out, f * 2, t, 0.25, 0.025, 'sine'); }
  if (k === 0) petik(c, out, akor[0], t, 0.9, 0.12, 'sine'); if (k === 4) petik(c, out, akor[1], t, 0.7, 0.08, 'sine');
  if (mode === 'main') { if (k === 0 || k === 3 || k === 6) tabuh(c, out, t, k !== 3 || i % 16 > 8); if (k % 2) tabuh(c, out, t, false); }
  else if (k === 0) tabuh(c, out, t, true);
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
