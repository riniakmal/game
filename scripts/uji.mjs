// Bot pemain. Pakai: node scripts/uji.mjs <url> <folder_gambar>
import puppeteer from 'puppeteer-core';
const [url, out] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));
const ukuran = [['laptop', 1280, 720, 'hijaiyah', 18], ['tegak', 390, 844, 'huruf', 4], ['datar', 844, 390, 'angka', 3]];
async function jalan([n, width, height, topik, lv]) {
  const ctx = await b.createBrowserContext(), p = await ctx.newPage(), galat = [];
  p.on('pageerror', (e) => galat.push(e.message)); p.on('console', (m) => ['error', 'warn'].includes(m.type()) && galat.push(m.text())); p.on('requestfailed', (r) => galat.push('GAGAL ' + r.url()));
  await p.setViewport({ width, height, hasTouch: n !== 'laptop', isMobile: n !== 'laptop' });
  await p.goto(`${url}#sekolah`);
  await p.evaluate((t) => { localStorage.setItem('balap-pintar-v1', JSON.stringify({ karakter: t === 'huruf' ? 'hana' : 'hasan', koin: 45, bintang: { [t]: [3, 2, 1, 1] } })); }, topik);
  await p.reload(); await tidur(2500);
  const foto = (x) => p.screenshot({ path: `${out}/${n}-${x}.png` });
  await foto('1beranda'); await p.click(`[data-t=${topik}]`); await tidur(200); if (topik === 'hijaiyah') await p.click('[data-b="3"]'); await foto('2level');
  await p.click(`[data-i="${lv}"]`); await tidur(200); await p.click('[data-j="0"]'); await tidur(500); await foto('3kenalan');
  await p.click('.utama');
  // Jawaban ke-2 sengaja salah lewat lajur; sisanya benar.
  await p.waitForFunction(() => __uji.game.gerbang, { timeout: 15000 });
  const t0 = Date.now(); let ke = 0, akhir = null, fotoBenar = false; const catat = [];
  const fps = p.evaluate(() => new Promise((r) => { let k = 0, t = performance.now(); (function f() { k++; performance.now() - t > 4000 ? r(Math.round(k / 4)) : requestAnimationFrame(f); })(); }));
  while (Date.now() - t0 < 50000 && !(await p.$('.hasil'))) {
    const g = await p.evaluate(() => { const q = __uji.game, g = q.gerbang; return g && { di: g.di, dijawab: g.dijawab, sisa: g.di - q.jarak, l: q.papan.findIndex((x) => x.item.id === g.item.id), opsi: q.papan.map((x) => x.item.label) }; });
    if (g && !g.dijawab && g.di !== akhir) {
      akhir = g.di; ke++;
      const l = ke === 2 ? (g.l + 1) % 3 : g.l; catat.push(g.opsi.join(' '));
      const x = width * (l + 0.5) / 3; n === 'laptop' ? await p.mouse.click(x, height * .6) : await p.touchscreen.tap(x, height * .6);
      if (ke === 1) { await p.waitForFunction(() => __uji.game.gerbang.di - __uji.game.jarak < 45); await foto('4soal'); }
      await fps;
      // Percepat simulasi setelah gambar diambil
      if (ke > 2) await p.evaluate(() => { const q = __uji.game; for (let i = 0; i < 400 && q.gerbang && !q.gerbang.dijawab; i++) q.langkah(0.016); });
      else { await p.waitForFunction(() => __uji.game.gerbang.dijawab); await tidur(350); await foto(ke === 1 ? '5benar' : '6salah'); }
    }
    if (ke > 2) await p.evaluate(() => { const q = __uji.game; for (let i = 0; i < 150 && q.mode === 'main' && (!q.gerbang || q.gerbang.dijawab); i++) q.langkah(0.016); });
    await tidur(40);
  }
  await tidur(2200); await foto('7hasil');
  const h = await p.evaluate(() => ({ teks: document.querySelector('.hasil')?.innerText, benar: __uji.game.benar, salah: __uji.game.salah, simpan: localStorage.getItem('balap-pintar-v1'), draw: __uji.game.r.info.render.calls, tri: __uji.game.r.info.render.triangles }));
  console.log(n, { fps: await fps, ke, ...h, catat, galat });
}
async function menu() {
  const p = await (await b.createBrowserContext()).newPage(), galat = []; p.on('pageerror', (e) => galat.push(e.message));
  await p.setViewport({ width: 390, height: 844 }); await p.goto(`${url}#sekolah`);
  await p.evaluate(() => localStorage.setItem('balap-pintar-v1', JSON.stringify({ koin: 45, bintang: { angka: [3] } }))); await p.reload();
  const cek = (n, ok) => console.log(ok ? 'OK  ' : 'GAGAL', n), d = () => p.evaluate(() => JSON.parse(localStorage.getItem('balap-pintar-v1')));
  await p.click('[data-h="60"]'); cek('koin kurang tidak bisa beli', (await d()).koin === 45);
  await p.click('[data-h="30"]'); cek('beli warna 30 koin', (await d()).koin === 15 && (await d()).warna === '#ff6fae');
  await p.click('[data-k=hana]'); cek('ganti karakter', (await d()).karakter === 'hana');
  await p.click('[data-t=angka]'); cek('semua level terbuka', !(await p.$('.peta :disabled')));
  await p.click('[data-i="1"]'); await p.click('.utama'); await p.waitForFunction(() => __uji.game.gerbang);
  await p.screenshot({ path: `${out}/menu-apel.png` });
  await p.keyboard.press('ArrowLeft'); cek('panah kiri', await p.evaluate(() => __uji.game.lajur === -1));
  await p.click('.jeda'); const a = await p.evaluate(() => __uji.game.jarak); await tidur(400); cek('jeda berhenti', a === await p.evaluate(() => __uji.game.jarak));
  await p.click('.lanjut'); await tidur(300); cek('lanjut berjalan', a < await p.evaluate(() => __uji.game.jarak));
  // Selalu salah: balapan tetap harus selesai.
  for (let i = 0; i < 400 && !(await p.$('.hasil')); i++) { await p.evaluate(() => { const q = __uji.game; for (let k = 0; k < 120 && q.mode === 'main'; k++) { if (q.gerbang && !q.gerbang.dijawab) q.pindah((q.papan.findIndex((x) => x.item.id === q.gerbang.item.id) + 1) % 3 - 1); q.langkah(0.03); } }); await tidur(20); }
  cek('selalu salah tetap selesai', !!(await p.$('.hasil'))); console.log('salah:', await p.evaluate(() => __uji.game.salah), 'galat menu:', galat);
  await p.click('.rumah'); cek('kembali ke beranda', !!(await p.$('.topik')));
}
await Promise.all([menu().catch((e) => console.log('menu ERROR', e.message)), ...ukuran.map((u) => jalan(u).catch((e) => console.log(u[0], 'ERROR', e.message)))]);
await b.close();
