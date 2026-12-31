// Uji pemasangan, luring, dan pembaruan memakai hasil build. Pakai: npm run build; node scripts/uji_aplikasi.mjs <folder_gambar>
import puppeteer from 'puppeteer-core'; import { createServer } from 'node:http'; import { readFileSync, readdirSync } from 'node:fs'; import { extname } from 'node:path';
const out = process.argv[2], tipe = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.woff2': 'font/woff2' };
let ubah = false, minta = [];
const layani = () => new Promise((ok) => { const s = createServer((q, r) => { const f = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace('/game/', '') || 'index.html'; minta.push(f); try { let d = readFileSync(`dist/${f}`); if (ubah && f === 'index.html') d = d.toString().replace('<title>Balap Pintar', '<title>Versi baru'); if (ubah && f === 'sw.js') d = d.toString().replace(/"index.html":"\w+"/, '"index.html":"baru"'); r.writeHead(200, { 'content-type': tipe[extname(f)] ?? 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } }); s.listen(8124, '127.0.0.1', () => ok(s)); });
const tutup = (s) => new Promise((ok) => { s.close(ok); s.closeAllConnections(); }), tidur = (ms) => new Promise((r) => setTimeout(r, ms)), cek = (n, ok) => console.log(ok ? 'OK   ' : 'GAGAL', n);
let srv = await layani();
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--mute-audio'] });
const p = await b.newPage(), galat = []; p.on('pageerror', (e) => galat.push(e.message)); await p.setViewport({ width: 390, height: 844, hasTouch: true });
const U = 'http://127.0.0.1:8124/game/', t0 = Date.now(); await p.goto(U); const cdp = await p.createCDPSession();
await p.waitForFunction(() => navigator.serviceWorker.controller, { timeout: 25000 }); const n = await p.evaluate(async () => (await (await caches.open('balap-pintar')).keys()).length), harap = readdirSync('dist', { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && e.name !== 'sw.js' && !e.name.endsWith('.md') && !/dist.mobil$/.test(e.parentPath)).length;
cek(`semua ${n} berkas tersimpan (${Date.now() - t0} ms)`, n === harap);
const { installabilityErrors: ie } = await cdp.send('Page.getInstallabilityErrors'), mf = await cdp.send('Page.getAppManifest'); cek(`bisa dipasang ${JSON.stringify(ie)}`, ie.length === 0 && mf.errors.length === 0);
await p.evaluate(() => (window.__info = document.querySelector('.info'))); await p.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => (window.__p = 1); e.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(e); }); cek('tombol Pasang muncul', !!(await p.$('.pasang:not([hidden])'))); cek('beranda tidak digambar ulang', await p.evaluate(() => window.__info.isConnected)); await p.screenshot({ path: `${out}/pwa-pasang.png` });
await p.click('.pasang'); await tidur(100); cek('dialog dipanggil, tombol hilang', (await p.evaluate(() => window.__p === 1)) && !(await p.$('.pasang:not([hidden])'))); await p.click('.info'); await p.screenshot({ path: `${out}/pwa-tentang.png` });
await tutup(srv); await p.reload(); cek('terbuka tanpa server', !!(await p.$('.topik')));
for (const [t, bag, i, g] of [['hijaiyah', 3, 23, 'balap'], ['angka', null, 3, 'balon'], ['baca', 1, 11, 'kereta']]) {
  await p.evaluate(() => { window.__n = 0; if (!window.__a) { window.__a = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...x) { if (this.buffer.duration > 0.2) window.__n++; return window.__a.apply(this, x); }; } });
  await p.click(`[data-t=${t}]`); if (bag !== null) await p.click(`[data-b="${bag}"]`); await p.click(`[data-i="${i}"]`); await p.click(`[data-g=${g}]`); await p.waitForSelector('.tanya:not([hidden])', { timeout: 12000 }); await tidur(900);
  cek(`luring: ${g} jalan dan bersuara`, (await p.evaluate(() => window.__n)) >= 2);
  if (g === 'kereta') { await p.goBack().catch(() => {}); await tidur(200); cek('tombol kembali = jeda', !!(await p.$('.tirai .lanjut'))); await p.goBack().catch(() => {}); await tidur(200); cek('kembali lagi tetap di jeda', !!(await p.$('.tirai .lanjut'))); await p.click('.tirai .rumah'); }
  else { await p.click('.jeda'); await p.click('.tirai .rumah'); }
}
await p.click('.iqro'); await p.click('[data-j="3"]'); await p.evaluate(() => (window.__n = 0)); await p.click('.huruf'); await tidur(500); cek('luring: buku Iqro bersuara', (await p.evaluate(() => window.__n)) === 1); await p.click('.kembali'); await p.click('.kembali');
await p.click('[data-t=huruf]'); await p.click('[data-i="0"]'); await p.goBack().catch(() => {}); await tidur(200); cek('kembali dari kartu ke level', !!(await p.$('.peta'))); await p.goBack().catch(() => {}); await tidur(200); cek('kembali dari level ke beranda', !!(await p.$('.topik')));
// Versi baru terbit saat anak sedang bermain: tidak boleh memotong permainan.
await p.click('[data-t=huruf]'); await p.click('[data-i="0"]'); ubah = true; minta = []; srv = await layani();
await p.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update()); await tidur(1500); cek('tidak dimuat ulang di tengah kegiatan', !!(await p.$('.kartu')) && (await p.title()) === 'Balap Pintar'); cek(`hanya berkas berubah yang diunduh (${minta})`, minta.filter((f) => f !== 'sw.js').length === 1);
await p.click('.kembali'); await Promise.all([p.waitForNavigation({ timeout: 5000 }).catch(() => {}), p.click('.kembali')]); await tidur(500); cek('versi baru aktif di beranda', (await p.title()) === 'Versi baru' && !!(await p.$('.topik')));
console.log('galat', galat); await b.close(); await tutup(srv);
