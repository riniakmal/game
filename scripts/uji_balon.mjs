// Bot tangkap balon: ketuk di posisi balon pada layar. Pakai: node scripts/uji_balon.mjs <url> <folder_gambar>
import puppeteer from 'puppeteer-core';
const [url, out] = process.argv.slice(2), tidur = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--mute-audio'] });
async function jalan([n, width, height, t, lv, bag]) {
  const p = await (await b.createBrowserContext()).newPage(), galat = []; p.on('pageerror', (e) => galat.push(e.message)); p.on('console', (m) => ['error', 'warn'].includes(m.type()) && galat.push(m.text()));
  await p.setViewport({ width, height, hasTouch: n !== 'laptop', isMobile: n !== 'laptop' }); await p.goto(`${url}#sekolah`);
  await p.evaluate((t) => localStorage.setItem('balap-pintar-v1', JSON.stringify({ karakter: t === 'huruf' ? 'hana' : 'hasan', bintang: { [t]: [1, 1, 1, 1] } })), t); await p.reload();
  const foto = (x) => p.screenshot({ path: `${out}/balon-${n}-${x}.png` });
  await p.click(`[data-t=${t}]`); if (bag) await p.click(`[data-b="${bag}"]`); await p.click(`[data-i="${lv}"]`); await tidur(200); await foto('1pilih'); await p.click('[data-g=balon]');
  const siap = () => p.waitForFunction(() => { const q = __uji.game.balon; return q.item && q.balon.every((x) => x.keadaan !== 'naik' || x.y > x.tuju - 0.6); }, { timeout: 15000 });
  const ketuk = async (benar) => { const [x, y] = await p.evaluate((benar) => { const q = __uji.game.balon; return q.diLayar(q.balon.find((x) => x.keadaan === 'naik' && (x.item.id === q.item.id) === benar)); }, benar); n === 'laptop' ? await p.mouse.click(x, y) : await p.touchscreen.tap(x, y); };
  const cek = (nama, ok) => console.log(ok ? 'OK   ' : 'GAGAL', n, nama), st = () => p.evaluate(() => { const q = __uji.game.balon; return { benar: q.benar, salah: q.salah, keliru: q.keliru, ke: q.ke }; });
  await siap(); await foto('2soal');
  const letak = await p.evaluate(() => { const q = __uji.game.balon, k = q.balon.map((x) => q.diLayar(x)); let min = 9; for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) min = Math.min(min, Math.hypot(k[i][0] - k[j][0], k[i][1] - k[j][1]) / (k[i][2] + k[j][2])); return { min, dalam: k.every(([x, y, r]) => x - r > -5 && x + r < innerWidth + 5 && y - r > 0 && y + r < innerHeight) }; });
  cek(`balon di dalam layar, tidak bertumpuk (${letak.min.toFixed(2)})`, letak.dalam && letak.min > 0.95);
  await ketuk(false); await tidur(250); await foto('3salah'); await ketuk(false); let s = await st(); cek('mobil tetap di tengah', await p.evaluate(() => Math.abs(__uji.game.x) < 0.01)); cek('dua kali keliru dihitung satu soal', s.salah === 1 && s.keliru === 2 && s.benar === 0);
  await ketuk(true); await tidur(130); await foto('4benar'); cek('balon benar meletus', (await st()).benar === 1);
  for (let k = 0; k < 7; k++) { await p.evaluate(() => { const q = __uji.game; for (let i = 0; i < 300 && !(q.balon.item && q.balon.balon.every((x) => x.keadaan !== 'naik' || x.y > x.tuju - 1)); i++) q.langkah(0.016); }); await siap();
    if (k === 1) { await p.evaluate(() => { for (let i = 0; i < 1500; i++) __uji.game.balon.langkah(0.03); }); await p.waitForFunction(() => { const q = __uji.game.balon, y = q.diLayar(q.balon.find((x) => x.item.id === q.item.id))[1]; return y > 110 && y < innerHeight - 20; }, { timeout: 15000 }); cek('balon lewat muncul lagi', true); }
    await ketuk(true); await tidur(40); }
  await p.waitForSelector('.hasil', { timeout: 8000 }); await tidur(1300); await foto('5hasil'); s = await st();
  cek('selesai 8 soal, bintang 2', s.benar === 8 && s.salah === 1 && await p.$$eval('.besar .ya', (e) => e.length) === 2);
  await p.click('.lagi'); await p.waitForFunction(() => __uji.game.mode === 'balon' && __uji.game.balon.ke === 0); cek('main lagi tetap balon', true); console.log(n, 'galat', galat);
}
await Promise.all([['laptop', 1280, 720, 'hijaiyah', 18, 3], ['tegak', 390, 844, 'huruf', 0], ['datar', 844, 390, 'angka', 3]].map((u) => jalan(u).catch((e) => console.log('GAGAL', u[0], e.message)))); await b.close();
