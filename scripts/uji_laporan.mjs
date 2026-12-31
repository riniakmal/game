// Pakai: node scripts/uji_laporan.mjs <url> <folder_gambar>
import puppeteer from 'puppeteer-core';
const [url, out] = process.argv.slice(2), b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--mute-audio'] });
const p = await b.newPage(), galat = [], cek = (n, ok) => console.log(ok ? 'OK   ' : 'GAGAL', n); p.on('pageerror', (e) => galat.push(e.message));
const masuk = async () => { await p.click('.ortu'); const [x, y] = (await p.$eval('.gerbang label', (e) => e.textContent)).match(/\d+/g); await p.type('#jawab', String(x * y)); await p.click('.gerbang .utama'); };
await p.setViewport({ width: 390, height: 844 }); await p.goto(url); await p.evaluate(() => localStorage.setItem('balap-pintar-v1', '{"tahu":{"balon":true}}')); await p.reload(); await p.screenshot({ path: `${out}/lap-0.png` });
await p.click('.ortu'); await p.type('#jawab', '1'); await p.click('.gerbang .utama'); cek('jawaban salah ditolak', !(await p.$('.laporan'))); await p.screenshot({ path: `${out}/lap-gerbang.png` }); await p.click('.batal');
await masuk(); cek('keadaan kosong', (await p.$eval('.laporan', (e) => e.innerText)).includes('Belum ada catatan')); await p.click('.tutup-laporan');
// Data nyata dari game: balon, soal 1 keliru lalu benar, soal 2 benar.
await p.waitForSelector('.ke-sekolah'); await p.click('.ke-sekolah'); await p.click('[data-t=hijaiyah]'); await p.click('[data-i="0"]'); await p.click('[data-g=balon]');
const siap = () => p.waitForFunction(() => { const q = __uji.game.balon; return q.item && q.balon.every((x) => x.keadaan !== 'naik' || x.y > x.tuju - 1); }, { timeout: 15000 });
const ketuk = async (ok) => { const [x, y] = await p.evaluate((ok) => { const q = __uji.game.balon; return q.diLayar(q.balon.find((x) => x.keadaan === 'naik' && (x.item.id === q.item.id) === ok)); }, ok); await p.mouse.click(x, y); };
await siap(); const id = await p.evaluate(() => __uji.game.balon.item.id); await ketuk(false); await ketuk(true); await new Promise((r) => setTimeout(r, 2500)); await siap(); await ketuk(true);
const d = await p.evaluate(() => JSON.parse(localStorage.getItem('balap-pintar-v1'))), h = Object.values(d.hari)[0];
cek('hanya percobaan pertama dihitung', d.catatan.hijaiyah[id].j === '0' && h.soal === 2 && h.benar === 1); cek('waktu tercatat', h.detik >= 5); cek('tertukar tercatat', Object.values(d.tertukar.hijaiyah)[0] === 1);
// Contoh data seminggu
await p.evaluate(() => { const hari = {}, k = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  [[0, 16, 13, 420], [1, 24, 17, 660], [3, 32, 25, 900], [4, 8, 5, 240], [6, 16, 12, 400]].forEach(([n, soal, benar, detik]) => (hari[k(n)] = { soal, benar, detik }));
  localStorage.setItem('balap-pintar-v1', JSON.stringify({ hari, koin: 40, catatan: { hijaiyah: { alif: { j: '111' }, ba: { j: '10100' }, ta: { j: '010' }, tsa: { j: '1' }, jim: { j: '0111' }, 'ba-i': { j: '11' } }, huruf: { A: { j: '111' }, B: { j: '1111' }, C: { j: '11' } }, baca: { buku: { j: '111' } }, angka: { 3: { j: '1111' }, '2+1': { j: '0' } } }, tertukar: { hijaiyah: { 'ba|ta': 5, 'jim|tsa': 1 } } })); });
await p.reload(); await masuk(); const t = await p.$eval('.laporan', (e) => e.innerText);
cek('ringkasan benar', t.includes('5 dari 7') && t.includes('75% dari 96') && t.includes('44 menit')); cek('saran ba dan ta', (await p.$eval('.saran', (e) => e.innerText)).includes('(ta)')); cek('tertukar >= 2 saja', (await p.$$('.tukar li')).length === 1); cek('status', t.includes('2 dari 28 dikuasai, 2 perlu latihan'));
await (await p.$$('.kolom'))[3].click(); cek('rincian batang', (await p.$eval('.grafik + .ket', (e) => e.textContent)).includes('32 soal'));
cek('tidak meluber ke samping', await p.evaluate(() => ui.scrollWidth <= innerWidth));
const tinggi = await p.$eval('.laporan', (e) => e.offsetHeight + 40); await p.setViewport({ width: 390, height: tinggi }); await p.screenshot({ path: `${out}/lap-hp.png` });
await p.setViewport({ width: 1280, height: 900 }); await p.screenshot({ path: `${out}/lap-laptop.png` });
await p.click('.latih'); cek('tombol latih buka level', !!(await p.$('.kartu'))); await p.click('.kembali'); await p.click('.kembali'); await p.click('.kembali'); await p.waitForSelector('.ortu'); await p.screenshot({ path: `${out}/lap-beranda.png` });
await masuk(); await p.click('.hapus'); cek('hapus minta konfirmasi', (await p.evaluate(() => __uji.data.koin)) === 40); await p.click('.hapus'); cek('hapus', await p.evaluate(() => __uji.data.koin === 0 && !__uji.data.catatan)); console.log('galat', galat); await b.close();
