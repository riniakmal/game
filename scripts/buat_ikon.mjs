// Render ikon aplikasi dari model 3D game. Pakai: node scripts/buat_ikon.mjs <url_dev> <folder_keluaran>
import puppeteer from 'puppeteer-core'; import { writeFileSync } from 'node:fs';
const [url, out] = process.argv.slice(2), b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11'] });
const p = await b.newPage(); await p.goto(url);
for (const [nama, px, jauh] of [['ikon-512', 512, 1.06], ['ikon-192', 192, 1.06], ['ikon-180', 180, 1.06], ['ikon-maskable-512', 512, 1.32]]) {
  const d = await p.evaluate(async (px, jauh) => {
    const { game } = __uji, S = game.scene.constructor, K = game.kam.constructor, R = game.r.constructor, { buatKart } = await import('/src/model.js');
    const s = new S(), k = buatKart('hasan', '#ff4b3e'); s.add(k); game.scene.children.filter((o) => o.isLight).forEach((l) => s.add(l.clone()));
    k.rotation.y = Math.PI + 0.42; k.children.at(-1).visible = false; k.position.x = -0.22;
    const kam = new K(30, 1, 0.1, 100); kam.position.set(0, 2.5, 8.1 * jauh); kam.lookAt(0, 1.32, 0);
    const r = new R({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(px * 2, px * 2, false); r.render(s, kam);
    const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'); x.fillStyle = '#8edcff'; x.fillRect(0, 0, px, px);
    x.fillStyle = '#ffc93c'; x.beginPath(); x.arc(px / 2, px * 0.47, px * 0.37 / jauh, 0, 7); x.fill(); x.fillStyle = '#5b6480'; const y = px * (0.5 + 0.27 / jauh); x.fillRect(0, y, px, px - y);
    x.imageSmoothingQuality = 'high'; x.drawImage(r.domElement, 0, 0, px, px); r.dispose(); return c.toDataURL('image/png').split(',')[1];
  }, px, jauh);
  writeFileSync(`${out}/${nama}.png`, Buffer.from(d, 'base64'));
}
await b.close();
