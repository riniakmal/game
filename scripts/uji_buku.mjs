// Uji buku Iqro: semua halaman semua jilid. Pakai: node scripts/uji_buku.mjs <url> <folder_gambar>
import puppeteer from 'puppeteer-core';
const [url, out] = process.argv.slice(2), tidur = (ms) => new Promise((r) => setTimeout(r, ms)), cek = (n, ok) => console.log(ok ? 'OK   ' : 'GAGAL', n);
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--mute-audio'] });
await Promise.all([[390, 844], [360, 640], [780, 360], [1280, 720]].map(async ([width, height]) => {
  const p = await (await b.createBrowserContext()).newPage(), galat = [], n = `${width}x${height}`; p.on('pageerror', (e) => galat.push(e.message)); p.on('console', (m) => ['error', 'warn'].includes(m.type()) && galat.push(m.text())); p.on('response', (r) => { if (r.url().includes('/audio/') && !/audio|octet/.test(r.headers()['content-type'] ?? '')) galat.push(`bukan suara: ${r.url()}`); });
  await p.setViewport({ width, height, hasTouch: true }); await p.goto(`${url}#sekolah`); await p.waitForSelector('.iqro');
  await p.evaluate(() => { window.__p = []; window.__o = 0; const a = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...x) { if (this.buffer.duration > 0.2) window.__p.push([performance.now(), document.querySelector('.huruf.aktif')?.dataset.u]); return a.apply(this, x); }; const o = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (...x) { window.__o++; return o.apply(this, x); }; });
  await p.click('.iqro'); const jilid = await p.$$eval('[data-j]:not([disabled])', (e) => e.length); let hal = 0; const lebar = [], sempit = [];
  for (let j = 0; j < jilid; j++) {
    await p.click(`[data-j="${j}"]`); const total = await p.$eval('.nomor small', (e) => +e.textContent.slice(1));
    for (let i = 1; i <= total; i++) {
      hal++; if ((await p.$eval('.nomor', (e) => parseInt(e.textContent))) !== i) cek(`${n} nomor halaman ${j + 1}.${i}`, false);
      if (await p.evaluate(() => { const m = document.querySelector('.lembar main'); return m.scrollWidth > m.clientWidth || [...document.querySelectorAll('.larik .arab')].some((x) => x.scrollWidth > x.clientWidth + 1); })) lebar.push(`${j + 1}.${i}`);
      const w = await p.$$eval('.huruf', (e) => Math.min(...e.map((x) => x.getBoundingClientRect().width))); if (w < 15) sempit.push(`${j + 1}.${i}:${w.toFixed(0)}`);
      if (width === 390 && i === total) await p.screenshot({ path: `${out}/buku-${j + 1}.png` });
      await p.click('.maju-hal');
    }
    await p.waitForSelector('.rak');
  }
  cek(`${n} ${jilid} jilid, ${hal} halaman terbuka`, jilid === 6 && hal > 90); cek(`${n} tidak ada yang terpotong ${lebar}`, !lebar.length); cek(`${n} huruf cukup lebar ${sempit}`, !sempit.length);
  await tidur(1500); await p.click('[data-j="1"]'); await tidur(700); const o = await p.evaluate(() => { window.__p = []; return window.__o; });
  await p.click('.larik .huruf'); await tidur(250); cek(`${n} sentuh huruf: menyala dan bersuara`, await p.evaluate(() => window.__p.length === 1 && document.querySelector('.huruf.aktif')?.dataset.u === '0')); await tidur(900); cek(`${n} padam setelah selesai`, !(await p.$('.huruf.aktif')));
  await p.evaluate(() => (window.__p = [])); await p.click('.dengarkan'); await tidur(600); await p.waitForFunction(() => !document.querySelector('.huruf.aktif'), { timeout: 15000 }); const urut = await p.evaluate(() => window.__p.map((x) => +x[1])); cek(`${n} satu baris berurutan ${urut}`, urut.length === 7 && urut.every((x, i) => x === i));
  cek(`${n} tanpa musik di buku`, (await p.evaluate(() => window.__o)) === o);
  await p.click('.maju-hal'); await p.click('.kembali'); cek(`${n} ingat halaman terakhir`, (await p.$eval('[data-j="1"] .sampai', (e) => e.textContent)) === 'Halaman 2 dari 16');
  await p.click('[data-j="1"]'); await p.goBack().catch(() => {}); await tidur(200); cek(`${n} tombol kembali HP ke rak`, !!(await p.$('.rak'))); await p.goBack().catch(() => {}); await tidur(200); cek(`${n} lalu ke beranda`, !!(await p.$('.topik'))); await tidur(1500); cek(`${n} musik kembali di beranda`, (await p.evaluate(() => window.__o)) > o); console.log(n, 'galat', galat);
}).map((x) => x.catch((e) => console.log('GAGAL', e.message)))); await b.close();
