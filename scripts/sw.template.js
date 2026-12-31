// Dibuat otomatis saat build (lihat vite.config.js). Menyimpan seluruh game supaya bisa dimainkan tanpa internet.
const BERKAS = __BERKAS__; // jalur -> sidik isi
const NAMA = 'balap-pintar', nanti = (f) => f.startsWith('mobil/') && !/kota|sedan/.test(f), kunci = (f) => new URL(`${f}?r=${BERKAS[f]}`, self.registration.scope).href;

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(NAMA), ada = new Set((await c.keys()).map((r) => r.url)), antre = Object.keys(BERKAS).filter((f) => !nanti(f) && !ada.has(kunci(f)));
  // Mobil 3D (7 MB) baru disimpan saat pertama dibuka. Hanya unduh yang berubah, 8 sekaligus supaya jaringan HP tidak kewalahan.
  await Promise.all(Array.from({ length: 8 }, async () => { for (let f; (f = antre.pop()); ) { const r = await fetch(kunci(f), { cache: 'no-cache' }); if (!r.ok) throw new Error(`${r.status} ${f}`); await c.put(kunci(f), r); } }));
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const c = await caches.open(NAMA), pakai = new Set(Object.keys(BERKAS).map(kunci));
  await Promise.all((await c.keys()).filter((r) => !pakai.has(r.url)).map((r) => c.delete(r))); await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), dasar = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || u.origin !== dasar.origin || !u.pathname.startsWith(dasar.pathname)) return;
  const f = decodeURIComponent(u.pathname.slice(dasar.pathname.length)) || 'index.html'; if (!Object.hasOwn(BERKAS, f)) return;
  e.respondWith(caches.open(NAMA).then((c) => c.match(kunci(f))).then((r) => r || (nanti(f) ? ambil(f) : fetch(e.request))));
});
async function ambil(f) { const r = await fetch(kunci(f)); if (r.ok) { const c = await caches.open(NAMA); await c.put(kunci(f), r.clone()).catch(() => {}); } return r; }
