// Petunjuk tangan, pujian, dan musik. Pakai: node scripts/uji_petunjuk.mjs <url> <folder_gambar>
import puppeteer from 'puppeteer-core';
const [url, out] = process.argv.slice(2), tidur = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--mute-audio'] });
const buka = async (w, h) => { const p = await (await b.createBrowserContext()).newPage(); p.galat = []; p.on('pageerror', (e) => p.galat.push(e.message)); p.on('console', (m) => ['error', 'warn'].includes(m.type()) && p.galat.push(m.text())); await p.setViewport({ width: w, height: h }); await p.goto(url); return p; };
async function tangan([g, w, h, t, bag]) {
  const p = await buka(w, h), n = `${g} ${w}x${h}`, cek = (x, ok) => console.log(ok ? 'OK   ' : 'GAGAL', n, x);
  await p.evaluate(() => { window.__putar = []; const a = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...x) { window.__putar.push(+this.buffer.duration.toFixed(2)); return a.apply(this, x); }; });
  await p.click(`[data-t=${t}]`); if (bag) await p.click(`[data-b="${bag}"]`); await p.click(`[data-i="${bag ? 6 : 0}"]`); await p.click(`[data-g=${g}]`);
  const benar = () => p.evaluate((g) => (g === 'balap' ? __uji.game.benar : g === 'balon' ? __uji.game.balon.benar : __uji.game.kereta.isi), g);
  await p.waitForFunction(() => { const t = document.querySelector('.tangan'); return t && !t.hidden; }, { timeout: 15000 }).catch(async () => { console.log('GAGAL', n, 'tangan tidak muncul (mungkin sudah di lajur benar)', await p.evaluate(() => __uji.game.lajur)); });
  await tidur(500); await p.screenshot({ path: `${out}/tangan-${g}-${w}.png` });
  for (let i = 0; i < (g === 'kereta' ? 2 : 1); i++) { await p.waitForFunction(() => !document.querySelector('.tangan').hidden, { timeout: 5000 }).catch(() => {}); const m = await p.$eval('.tangan', (e) => (e.hidden ? null : e.style.transform.match(/-?[\d.]+/g).map(Number))); if (m) await p.mouse.click(m[0], m[1]); if (g === 'kereta') { await tidur(150); cek(`ketukan ${i + 1} tepat`, (await benar()) === i + 1); } }
  await p.waitForFunction(() => /ok/.test(document.querySelector('.kabar')?.className), { timeout: 15000 }); cek('mengikuti tangan = jawaban benar', await p.evaluate((g) => (g === 'balap' ? __uji.game.benar === 1 && __uji.game.salah === 0 : __uji.game[g].benar === 1 && __uji.game[g].salah === 0), g));
  cek('tidak masuk laporan, tanda sudah tahu', await p.evaluate((g) => !__uji.data.hari?.[Object.keys(__uji.data.hari)[0]]?.soal && __uji.data.tahu[g], g));
  const ke = await p.evaluate(() => window.__putar.length), teks = await p.$eval('.kabar span', (e) => e.innerText); await p.waitForFunction((g) => (g === 'balap' ? __uji.game : __uji.game[g]).ke === 2, { timeout: 15000 }, g);
  cek(`huruf lalu pujian "${teks.split('\n').at(-2) ?? teks}" (${JSON.stringify(await p.evaluate((k) => window.__putar.slice(k), ke))})`, await p.evaluate((k) => window.__putar.length - k >= 2, ke));
  await tidur(1600); cek('soal kedua tanpa tangan', await p.$eval('.tangan', (e) => e.hidden)); console.log(n, 'galat', p.galat);
}
async function musik() {
  const p = await buka(1280, 720), cek = (x, ok) => console.log(ok ? 'OK   ' : 'GAGAL', 'musik', x);
  await p.evaluate(() => { window.__o = 0; const a = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (...x) { window.__o++; return a.apply(this, x); }; });
  const hitung = async () => { const a = await p.evaluate(() => window.__o); await tidur(1500); return (await p.evaluate(() => window.__o)) - a; };
  await p.click('.info'); await p.click('.tutup'); await tidur(300); const bunyi = await hitung(); cek(`berbunyi setelah sentuhan (${bunyi} nada dalam 1,5 detik)`, bunyi > 5); await p.screenshot({ path: `${out}/musik-nyala.png` });
  await p.click('.musik'); await tidur(300); cek('dimatikan', (await hitung()) === 0); await p.screenshot({ path: `${out}/musik-mati.png` }); await p.reload(); cek('pilihan diingat', (await p.$eval('.musik', (e) => e.getAttribute('aria-pressed'))) === 'false'); await p.click('.musik'); 
  console.log(await p.evaluate(async () => { const { langkahMusik } = await import('/src/musik.js'), hasil = {}; for (const m of ['menu', 'main']) { const c = new OfflineAudioContext(1, 22050 * 30, 22050), g = c.createGain(); g.gain.value = 0.8; g.connect(c.destination); let t = 0, i = 0; while (t < 29) t += langkahMusik(c, g, i++, t, m); const d = (await c.startRendering()).getChannelData(0); let s = 0, x = 0; for (const v of d) { s += v * v; x = Math.max(x, Math.abs(v)); } hasil[m] = { rms: +Math.sqrt(s / d.length).toFixed(4), puncak: +x.toFixed(3) }; } return hasil; }), 'suara pelajaran rms ~0.11-0.12; saat bicara musik x0.2'); console.log('musik galat', p.galat);
}
await Promise.all([musik(), ...[['balap', 390, 844, 'hijaiyah'], ['balon', 844, 390, 'huruf'], ['kereta', 390, 844, 'baca', 1]].map(tangan)].map((x) => x.catch((e) => console.log('GAGAL', e.message)))); await b.close();
