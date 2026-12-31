import { hentikanMusik, mainkanMusik } from './musik.js';

const VERSI = 5; // naikkan setiap berkas suara diganti, supaya browser tidak memutar simpanan lama
let ctx, suaraId = null;
const klip = new Map();
let busMusik = null, musikNyala = true;
const VOL_MUSIK = 0.8, VOL_REDUP = 0.16; // musik mengecil saat ada suara pelajaran
let giliran = 0; // naik setiap ada ucapan baru, supaya ucapan lama berhenti
let sumber = null;

const cariSuara = () => { suaraId = window.speechSynthesis?.getVoices().find((v) => /^(id|in)([-_]|$)/i.test(v.lang)) || null; };
cariSuara();
window.speechSynthesis?.addEventListener?.('voiceschanged', cariSuara);

/** Pengolah suara browser, untuk suara mobil. */
export const konteks = () => { bangunkan(); return ctx; };
/** Browser hanya mengizinkan suara setelah layar disentuh. */
export function bangunkan() {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  if (!busMusik) { busMusik = ctx.createGain(); busMusik.gain.value = VOL_MUSIK; busMusik.connect(ctx.destination); }
  if (musikNyala) mainkanMusik(ctx, busMusik);
}
export function aturMusik(nyala) {
  musikNyala = nyala; if (!ctx) return; // mulai setelah layar disentuh
  if (nyala) mainkanMusik(ctx, busMusik); else hentikanMusik();
  busMusik?.gain.cancelScheduledValues(0); busMusik?.gain.setTargetAtTime(nyala ? VOL_MUSIK : 0, ctx.currentTime, 0.08);
}
function redupkan(detik) {
  if (!busMusik || !musikNyala) return; const g = busMusik.gain, t = ctx.currentTime;
  g.cancelScheduledValues(t); g.setTargetAtTime(VOL_REDUP, t, 0.04); g.setTargetAtTime(VOL_MUSIK, t + detik + 0.25, 0.35);
}
const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));

async function muat(url) {
  if (!klip.has(url)) {
    const p = fetch(`${import.meta.env.BASE_URL}${url}?v=${VERSI}`).then((r) => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b));
    p.catch(() => klip.delete(url));
    klip.set(url, p);
  }
  return klip.get(url);
}
export const siapkan = (items) => { bangunkan(); items.forEach((i) => [i.audio, i.audioJawab].forEach((u) => u && muat(u).catch(() => {}))); };

async function putar(url, g) {
  const buf = await muat(url);
  if (g !== giliran) return;
  await new Promise((r) => {
    sumber = ctx.createBufferSource(); sumber.buffer = buf; sumber.connect(ctx.destination);
    redupkan(buf.duration); sumber.onended = r; sumber.start(); setTimeout(r, buf.duration * 1000 + 300);
  });
}
function bicara(teks) {
  if (!suaraId) return Promise.resolve();
  return new Promise((r) => {
    const u = new SpeechSynthesisUtterance(teks);
    u.voice = suaraId; u.lang = suaraId.lang; u.rate = 0.85; u.pitch = 1.15;
    u.onend = u.onerror = r; setTimeout(r, 5000);
    speechSynthesis.speak(u);
  });
}
export function diam() { giliran++; try { sumber?.stop(); } catch { /* sudah selesai */ } window.speechSynthesis?.cancel(); }

export async function ucapkan(item, { kali = 1, jawab = false } = {}) {
  bangunkan(); diam();
  const g = giliran;
  for (let i = 0; i < kali && g === giliran; i++) {
    if (i) await tunggu(450);
    if (g !== giliran) return;
    try { await putar((jawab && item.audioJawab) || item.audio, g); }
    catch (e) { console.warn('Audio gagal dimuat', e); const t = (jawab && item.ucapJawab) || item.ucap; if (t && g === giliran) await bicara(t); }
  }
}
/** Ucapkan beberapa suara berurutan, misalnya bu - ku - buku. saat(x) dipanggil tepat sebelum x diucapkan. */
export async function rangkai(items, jeda = 160, saat) {
  bangunkan(); diam(); const g = giliran;
  for (const x of items) { if (g !== giliran) return; saat?.(x); try { await putar(x.audio, g); } catch (e) { console.warn('Audio gagal dimuat', e); } await tunggu(x.jeda ?? jeda); }
}
export const kalimat = (nama) => ucapkan({ audio: `audio/kalimat/${nama}.mp3` });

function nada(f, t, lama, tipe = 'triangle', vol = 0.12, f2 = f) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + t;
  o.type = tipe; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(f2, s + lama);
  g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + lama);
  o.connect(g).connect(ctx.destination); o.start(s); o.stop(s + lama + 0.02);
}
export const efek = {
  klik: () => nada(520, 0, 0.09, 'triangle', 0.08, 700),
  benar: () => { [659, 880, 1175].forEach((f, i) => nada(f, i * 0.07, 0.2)); nada(140, 0, 0.7, 'sawtooth', 0.035, 520); },
  salah: () => nada(300, 0, 0.3, 'sine', 0.12, 170),
  letus: () => { nada(900, 0, 0.07, 'square', 0.09, 160); nada(200, 0.01, 0.1, 'sawtooth', 0.07, 60); },
  peluit: () => { for (const t of [0, 0.28]) { nada(587, t, 0.2, 'square', 0.04); nada(740, t, 0.2, 'square', 0.04); } },
  hitung: () => nada(440, 0, 0.18),
  mulai: () => nada(880, 0, 0.45),
  menang: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => nada(f, i * 0.13, 0.28)),
};
