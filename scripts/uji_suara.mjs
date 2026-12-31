// Pastikan setiap berkas suara ada, terbaca, dan benar-benar diputar. Pakai: node scripts/uji_suara.mjs <url> <folder_gambar> [firefox|chrome] <exe>
import puppeteer from 'puppeteer-core';
const [url, out, browser, executablePath] = process.argv.slice(2);
const b = await puppeteer.launch({ browser, executablePath, headless: true, ...(browser === 'firefox' ? { extraPrefsFirefox: { 'media.autoplay.default': 0, 'media.volume_scale': '0.0' } } : { args: ['--mute-audio'] }) });
const p = await b.newPage(), galat = []; p.on('pageerror', (e) => galat.push(e.message));
await p.setViewport({ width: 390, height: 844 }); await p.goto(`${url}#sekolah`);
console.log(browser, await p.evaluate(async () => {
  const { TOPIK } = await import('/src/materi.js'), c = new AudioContext(), gagal = [];
  const u = new Set(['audio/kalimat/mulai.mp3', 'audio/kalimat/hebat.mp3']);
  Object.values(TOPIK).forEach((t) => t.level.forEach((l) => l.baru.forEach((x) => [x.audio, x.audioJawab].forEach((a) => a && u.add(a)))));
  let min = 9, max = 0;
  await Promise.all([...u].map(async (a) => { try { const d = (await c.decodeAudioData(await (await fetch('/' + a)).arrayBuffer())).duration; min = Math.min(min, d); max = Math.max(max, d); } catch { gagal.push(a); } }));
  const asli = AudioBufferSourceNode.prototype.start; window.__putar = [];
  AudioBufferSourceNode.prototype.start = function (...a) { window.__putar.push(+this.buffer.duration.toFixed(2)); return asli.apply(this, a); };
  return { berkas: u.size, gagal, min, max, suaraBawaan: speechSynthesis.getVoices().filter((v) => v.lang.startsWith('id')).length };
}));
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));
for (const [t, bag] of [['huruf'], ['angka'], ['hijaiyah', 1], ['hijaiyah', 3]]) {
  await p.click(`[data-t=${t}]`); if (bag) await p.click(`[data-b="${bag}"]`);
  if (bag) await p.screenshot({ path: `${out}/${browser}-level${bag}.png` });
  await p.evaluate(() => { window.__putar = []; ui.querySelector('[data-i]').click(); });
  await p.click('[data-j="1"]'); await tidur(500);
  if (bag) await p.screenshot({ path: `${out}/${browser}-kenalan${bag}.png` });
  const kartu = await p.evaluate(() => window.__putar.length);
  await p.click('.utama'); await p.waitForFunction(() => __uji.game.gerbang, { timeout: 15000 }); await tidur(900);
  console.log(t, bag ?? '', 'kartu:', kartu, 'balapan:', await p.evaluate(() => [window.__putar.slice(1), __uji.game.papan.map((x) => x.item.nama).join(' | ')]));
  await p.click('.jeda'); await p.click('.rumah');
}
await p.click('.info'); await tidur(100); await p.screenshot({ path: `${out}/${browser}-tentang.png` }); await p.click('.tutup');
console.log('galat', galat); await b.close();
