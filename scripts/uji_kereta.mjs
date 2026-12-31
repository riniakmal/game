// Bot kereta kata: ketuk peti di posisi layarnya. Pakai: node scripts/uji_kereta.mjs <url> <folder_gambar>
import puppeteer from 'puppeteer-core';
const [url, out] = process.argv.slice(2), tidur = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--mute-audio'] });
async function jalan([n, width, height, lv, karakter]) {
  const p = await (await b.createBrowserContext()).newPage(), galat = []; p.on('pageerror', (e) => galat.push(e.message)); p.on('console', (m) => ['error', 'warn'].includes(m.type()) && galat.push(m.text()));
  await p.setViewport({ width, height, hasTouch: n !== 'laptop', isMobile: n !== 'laptop' }); await p.goto(`${url}#sekolah`);
  await p.evaluate((k) => localStorage.setItem('balap-pintar-v1', JSON.stringify({ karakter: k, bintang: { baca: Array(12).fill(1) } })), karakter); await p.reload(); await tidur(400);
  const foto = (x) => p.screenshot({ path: `${out}/kereta-${n}-${x}.png` }), cek = (nama, ok) => console.log(ok ? 'OK   ' : 'GAGAL', n, nama);
  await foto('0beranda'); await p.click('[data-t=baca]'); await p.click('[data-b="0"]'); if (n === 'tegak') { await foto('0suku'); await p.click('[data-i="0"]'); await tidur(100); cek('level suku punya balapan dan balon', (await p.$$('[data-g]')).length === 2); await foto('0kartu'); await p.click('.kembali'); }
  await p.click('[data-b="1"]'); await tidur(100); await foto('1level'); await p.click(`[data-i="${lv}"]`); await tidur(200); await foto('2kartu');
  await p.evaluate(() => { window.__putar = []; const a = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...x) { window.__putar.push(+this.buffer.duration.toFixed(2)); return a.apply(this, x); }; });
  await p.click('[data-g=kereta]');
  const maju = () => p.evaluate(() => { const q = __uji.game; for (let i = 0; i < 700 && !(q.kereta.fase === 'pilih' && q.kereta.peti.every((x) => x.keadaan !== 'tunggu' || x.umur > 0.4)) && !q.kereta.usai && q.kereta.jalan; i++) q.langkah(0.016); });
  const siap = async () => { for (let i = 0; i < 100; i++) { if (await p.evaluate(() => { const k = __uji.game.kereta; return k.fase === 'pilih' && k.peti.every((x) => x.keadaan !== 'tunggu' || (x.umur > 0.4 && x.kecil === 1)); })) return; await tidur(80); } throw new Error('tidak siap'); };
  const ketuk = async (benar) => { const [x, y] = await p.evaluate((benar) => { const k = __uji.game.kereta; return k.diLayar(k.peti.find((x) => x.keadaan === 'tunggu' && (x.suku === k.item.suku[k.isi]) === benar)); }, benar); n === 'laptop' ? await p.mouse.click(x, y) : await p.touchscreen.tap(x, y); };
  const st = () => p.evaluate(() => { const { isi, salah, benar, n, fase, keliru } = __uji.game.kereta; return { isi, salah, benar, n, fase, keliru }; });
  await siap(); await tidur(900); await foto('3soal');
  const letak = await p.evaluate(() => { const k = __uji.game.kereta, q = k.peti.filter((x) => x.keadaan === 'tunggu').map((x) => k.diLayar(x)); let min = 9; q.forEach((a, i) => q.slice(0, i).forEach((c) => (min = Math.min(min, Math.max(Math.abs(a[0] - c[0]), Math.abs(a[1] - c[1])) / (a[2] + c[2]))))); return { n: q.length, min, dalam: q.every(([x, y, r]) => x - r > 0 && x + r < innerWidth && y + r < innerHeight) }; });
  cek(`peti di dalam layar dan terpisah (${letak.n} peti, ${letak.min.toFixed(2)})`, letak.dalam && letak.min > 0.95);
  await ketuk(false); await tidur(200); await ketuk(false); let s = await st(); cek('dua keliru dihitung satu', s.salah === 1 && s.keliru === 2 && s.isi === 0);
  await ketuk(true); await tidur(900); await foto('4satu'); cek('suku pertama masuk', (await st()).isi === 1);
  await p.evaluate(() => (window.__putar = [])); const N = (await st()).n; for (let i = 1; i < N; i++) { await ketuk(true); await tidur(150); }
  await tidur(1700); await foto('5kata'); await tidur(1700 + N * 300); cek(`suara: suku lalu kata (${JSON.stringify(await p.evaluate(() => window.__putar))})`, await p.evaluate((N) => window.__putar.length >= N * 2, N)); // N-1 ketukan + N suku + 1 kata
  for (let k = 0; k < 7; k++) { await maju(); await siap(); for (let i = 0, m = (await st()).n; i < m; i++) { await ketuk(true); await tidur(30); } await tidur(30); }
  await p.evaluate(() => { const q = __uji.game; for (let i = 0; i < 500 && !q.kereta.usai; i++) q.langkah(0.016); });
  await p.waitForSelector('.hasil', { timeout: 5000 }); await tidur(1300); await foto('6hasil'); s = await st();
  cek('selesai 8 kata, bintang 2', s.benar === 8 && s.salah === 1 && await p.$$eval('.besar .ya', (e) => e.length) === 2);
  await p.click('.rumah'); cek('beranda bersih', await p.evaluate(() => !__uji.game.kereta.akar.visible && __uji.game.mode === 'menu')); console.log(n, 'galat', [...new Set(galat)]);
}
await Promise.all([['laptop', 1280, 720, 11, 'hana'], ['tegak', 390, 844, 6, 'hasan'], ['datar', 844, 390, 11, 'hasan']].map((u) => jalan(u).catch((e) => console.log('GAGAL', u[0], e.message)))); await b.close();
