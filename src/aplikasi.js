// Pemasangan ke layar HP, main tanpa internet, dan pembaruan versi.
let ajakan = null, adaBaru = false, saatBerubah = () => {};
export const terpasang = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
export const apel = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
export const bisaPasang = () => !terpasang() && (!!ajakan || apel);
export const adaVersiBaru = () => adaBaru;

/** true bila browser menampilkan dialog pemasangannya sendiri. */
export async function pasang() {
  if (!ajakan) return false; const a = ajakan; ajakan = null; a.prompt(); await a.userChoice; saatBerubah(); return true;
}
export function siapkanAplikasi(berubah) {
  saatBerubah = berubah;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ajakan = e; berubah(); });
  addEventListener('appinstalled', () => { ajakan = null; navigator.storage?.persist?.(); berubah(); });
  if (!import.meta.env.PROD || !navigator.serviceWorker) return;
  const lama = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (lama) { adaBaru = true; berubah(); } });
  const daftar = () => navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((r) => document.addEventListener('visibilitychange', () => document.hidden || r.update().catch(() => {}))).catch((e) => console.warn('Mode tanpa internet tidak aktif', e));
  if (document.readyState === 'complete') daftar(); else addEventListener('load', daftar);
}
