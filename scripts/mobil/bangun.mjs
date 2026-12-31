// Susun mobil siap main: node bangun.mjs <folder_keluar> [nama...]
import { bakukan } from './baku.mjs'; import { DAFTAR } from './daftar.mjs'; import { kotak, pulau, gunting, belah, balikSegitiga, petakan, tulis } from './lib.mjs';
import { dedup, prune, weld, simplify, textureCompress, reorder, quantize } from '@gltf-transform/functions'; import { EXTMeshoptCompression } from '@gltf-transform/extensions'; import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp'; import { statSync, mkdirSync } from 'fs';
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const [, , KELUAR, ...pilih] = process.argv; mkdirSync(KELUAR, { recursive: true });
const cermin = (d) => { petakan(d, ([x, y, z]) => [-x, y, z], ([x, y, z]) => [-x, y, z]); d.forEach(balikSegitiga); };
const gabung = (dq) => ({ ...dq[0], ...dq.reduce((h, q) => { const o = h.pos.length/3; return { pos: Float32Array.from([...h.pos, ...q.pos]), nor: Float32Array.from([...h.nor, ...q.nor]), uv: Float32Array.from([...h.uv, ...q.uv]), idx: Uint32Array.from([...h.idx, ...[...q.idx].map((i) => i+o)]) }; }, { pos: [], nor: [], uv: [], idx: [] }) });
const salin = (q) => ({ ...q, pos: q.pos.slice(), nor: q.nor.slice(), uv: q.uv.slice(), idx: q.idx.slice() });
const sisi = (k) => (k.t[0] < 0 ? 'ki' : 'ka');
function balok(bahan, x, y, z, w, h, d) { // kotak bersudut tumpul ringan
  const pos = [], nor = [], idx = [], r = Math.min(w, h, d) * .22, H = [w/2, h/2, d/2];
  for (let s = 0; s < 3; s++) for (const t of [-1, 1]) { const a = (s+1)%3, b = (s+2)%3, o = pos.length/3; for (const [i, j] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { const p = [0,0,0], n = [0,0,0]; p[s] = t*H[s]; p[a] = i*(H[a]-r); p[b] = j*(H[b]-r); n[s] = t; n[a] = i*.35; n[b] = j*.35; pos.push(p[0]+x, p[1]+y, p[2]+z); nor.push(...n); } t > 0 ? idx.push(o, o+1, o+2, o, o+2, o+3) : idx.push(o, o+2, o+1, o, o+3, o+2); }
  const c = (sx, sy, sz) => [[sx*H[0], sy*(H[1]-r), sz*(H[2]-r)], [sx*(H[0]-r), sy*H[1], sz*(H[2]-r)], [sx*(H[0]-r), sy*(H[1]-r), sz*H[2]]];
  const tri = (p, n) => { const o = pos.length/3; const u = p[1].map((v, k) => v-p[0][k]), v = p[2].map((q, k) => q-p[0][k]), g = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]], ok = g[0]*n[0]+g[1]*n[1]+g[2]*n[2] > 0, l = Math.hypot(...n); p.forEach((q) => { pos.push(q[0]+x, q[1]+y, q[2]+z); nor.push(...n.map((m) => m/l)); }); idx.push(...(ok ? [o, o+1, o+2] : [o, o+2, o+1])); };
  for (const i of [-1,1]) for (const j of [-1,1]) for (const k of [-1,1]) tri(c(i,j,k), [i,j,k]);
  for (const i of [-1,1]) for (const j of [-1,1]) { const A = c(i,j,-1), B = c(i,j,1); tri([A[0],A[1],B[0]], [i,j,0]); tri([A[1],B[1],B[0]], [i,j,0]); const C = c(i,-1,j), D = c(i,1,j); tri([C[0],C[2],D[0]], [i,0,j]); tri([C[2],D[2],D[0]], [i,0,j]); const E = c(-1,i,j), F = c(1,i,j); tri([E[1],E[2],F[1]], [0,i,j]); tri([E[2],F[2],F[1]], [0,i,j]); }
  const n = pos.length/3; return { nama: 'balok', bahan, pos: Float32Array.from(pos), nor: Float32Array.from(nor), uv: new Float32Array(n*2), idx: Uint32Array.from(idx) };
}
/** Bahan polos baru di dokumen. */
const polos = (doc, nama, w, kasar = .7, logam = 0) => doc.createMaterial(nama).setBaseColorFactor([...w, 1]).setRoughnessFactor(kasar).setMetallicFactor(logam);

/** Aturan umum dari nama; mengembalikan nama bagian atau null (berarti badan). */
const UMUM = [
  [/wheel_?F_?L/i, 'roda_dki'], [/wheel_?F_?R/i, 'roda_dka'], [/wheel_?R_?L/i, 'roda_bki'], [/wheel_?R_?R/i, 'roda_bka'],
  [/steering_wheel/i, 'setir'], [/numberplate/i, 'buang'],
  [/(door\w*(_|\b)f_?l|door_FR001)/i, 'pintu_dki'], [/door\w*(_|\b)f_?r/i, 'pintu_dka'], [/door\w*(_|\b)r_?l/i, 'pintu_bki'], [/door\w*(_|\b)r_?r/i, 'pintu_bka'], [/trunk_?door|door_trunk|door_rear/i, 'bagasi'],
  [/^cargodoor_left/i, 'bagasi_ki'], [/^cargodoor_right/i, 'bagasi_ka'], [/^door\w*_left|sidemirror_left/i, 'pintu_dki'], [/^door\w*_right|sidemirror_right/i, 'pintu_dka'],
  [/hood/i, 'kap'], [/^engine/i, 'mesin'], [/^seats/i, 'jok'], [/dashboard/i, 'dasbor'],
  [/headlights?_glass|^headlights\/headlights_riverside/i, 'lampu_dpn'], [/turnsignals?_glass.*(front|_f\b)|glass_turnsignal_front/i, 'sein_dpn'], [/turnsignals?_(rear_glass|glass_rear)/i, 'sein_blk'], [/(sto?i?plights?|brakelights?)_glass/i, 'lampu_blk'],
];
const umum = (q) => UMUM.find(([r]) => r.test(q.nama))?.[1] ?? 'badan';
const kanankan = /dashboard|steering|gearknob/i;

function suv(d, doc, mpv) {
  const jok = polos(doc, 'jok', mpv ? [.62, .5, .36] : [.16, .17, .2], .75), dalam = polos(doc, 'dalam', mpv ? [.38, .32, .26] : [.1, .1, .115], .85), das = polos(doc, 'dasbor', [.06, .06, .07], .6), P = new Map(), ke = (n, q) => (P.has(n) ? P.get(n) : P.set(n, []).get(n)).push(q);
  const pintu = (k) => Math.abs(k.t[0]) > .5 && k.u[2] < 1.3 && k.a[1] > .3 && k.a[2] > -.95 && k.b[2] < 1.25 ? `pintu_${k.t[2] < .2 ? 'd' : 'b'}${sisi(k)}` : null;
  cermin(d.filter((q) => /^interior/.test(q.nama)));
  const kapB = [[[1,0,0], -.63], [[-1,0,0], -.63], [[0,0,1], -1.9], [[0,0,-1], 1.0], [[0,1,.12], .66]], bgB = [[[1,0,0], -.56], [[-1,0,0], -.56], [[0,1,0], .74], [[0,-1,0], -1.485], [[0,.55,1], 2.42]];
  for (const q of d) for (const x of pulau(q, 1e-4)) { const k = kotak([x]), n = x.idx.length/3;
    if (/^wheels/.test(q.nama)) { ke(`roda_${k.t[2] < 0 ? 'd' : 'b'}${sisi(k)}`, x); continue; }
    if (/^interior/.test(q.nama)) { const p = pintu(k); if (p && k.u[1] > .8) { ke(p, { ...x, bahan: dalam }); continue; } if (n === 96) { ke('setir', { ...x, bahan: das }); continue; } if (n === 208 || n === 154 || n === 28) { ke('jok', { ...x, bahan: jok }); if (mpv && (n === 208 || n === 28)) { const s = salin(x); petakan([s], ([a, b, c]) => [a*.7, b+.1, c+.6]); ke('jok', { ...s, bahan: jok }); } continue; } if (n === 120) { ke('bagasi', { ...x, bahan: dalam }); continue; } ke('badan', { ...x, bahan: n === 616 ? dalam : das }); continue; }
    if (/body/.test(q.nama) && n > 2000) { const [a, s] = gunting(x, kapB); ke('kap', a); for (const y of s) { const [b, t] = gunting(y, bgB); if (b.idx.length) ke('bagasi', b); t.forEach((z) => ke('badan', z)); } continue; }
    if (/^light/.test(q.nama)) { ke(k.t[2] < 0 ? (n === 80 ? 'sein_dpn' : 'lampu_dpn') : 'lampu_blk', x); continue; }
    if (k.a[2] > 1.7 && k.b[1] > .75 && k.a[1] > .7) { ke('bagasi', x); continue; }
    ke(pintu(k) ?? 'badan', x); }
  if (mpv) for (const [n, dq] of P) if (!/^roda/.test(n)) petakan(dq, ([x, y, z]) => { const h = Math.max(0, y-.6), e = Math.max(0, Math.min(1, (z-1.0)/.9)); return [x*1.03, y + h*.2, z + Math.max(0, z-1.72)*.45 + e*Math.min(1, h/.8)*.34 + (z < -1.72 ? (z+1.72)*.3 : 0)]; });
  return P;
}
function angkot(d, doc) {
  const jok = polos(doc, 'jok', [.12, .2, .42], .7), lantai = polos(doc, 'dalam', [.16, .16, .17], .9), P = new Map(), ke = (n, q) => (P.has(n) ? P.get(n) : P.set(n, []).get(n)).push(q);
  cermin(d.filter((q) => /Wheel Stee|Cockpit/.test(q.nama)));
  for (const q of d) { if (/Lic|Front Li0|Back Door |Tire LB(004|001)|Rim One|Steel Rim[03]|Rim LB001/.test(q.nama)) continue;
    if (/Tire LB003|Rim LB003|Steel Rim2/.test(q.nama)) { ke('roda_bka', q); continue; } if (/Tire LB002|Rim LB002|Steel Rim1/.test(q.nama)) { ke('roda_bki', q); continue; }
    if (/^Wheel Stee/.test(q.nama)) { ke('setir', q); continue; } if (/^Seat/.test(q.nama)) { ke('jok', { ...q, bahan: jok }); continue; } if (/^Stops/.test(q.nama)) { ke('lampu_blk', q); continue; } if (/^Signal/.test(q.nama)) { ke('sein_dpn', q); continue; } if (/^Headlights/.test(q.nama)) { ke('lampu_dpn', q); continue; }
    if (/^Back  Door/.test(q.nama)) { for (const x of pulau(q, 1e-4)) ke(kotak([x]).a[1] > .5 ? 'bagasi' : 'badan', x); continue; }
    for (const s of /Object_12[27]$/.test(q.nama) ? belah(q, [1, 0, 0], 0) : [q]) for (const x of pulau(s, 1e-4)) { const k = kotak([x]), m = Math.abs(k.t[0]) > .4 && k.u[0] < .5;
      if (/Lights/.test(q.nama) && k.a[2] > 1.4) ke('bagasi', x); else if (m && k.a[2] > -1.57 && k.b[2] < -.47 && k.b[2]-k.a[2] > .03 && !(k.a[2] > -1.2 && k.b[1] > 1.7) && !(k.b[2] < -1.47)) ke(`pintu_d${sisi(k)}`, x); else if (m && k.t[0] < 0 && k.a[2] > -.43 && k.b[2] < .565 && !(k.u[2] < .05)) ke('pintu_bki', x); else ke('badan', x); } }
  for (const s of [-1, 1]) { ke('jok', balok(jok, s*.42, .82, .62, .34, .1, 1.5)); ke('jok', balok(jok, s*.585, 1.08, .62, .07, .38, 1.5)); } ke('badan', balok(lantai, 0, .52, .1, 1.24, .05, 2.9)); for (const s of [-1, 1]) ke('badan', balok(lantai, s*.42, .66, .62, .3, .24, 1.45));
  for (const s of ['ki', 'ka']) { const c = P.get(`roda_b${s}`).map(salin); petakan(c, ([x, y, z]) => [x, y, z-1.9]); P.set(`roda_d${s}`, c); }
  return P;
}
function bus(d, doc) {
  const jok = polos(doc, 'jok', [.45, .06, .08], .8), dalam = polos(doc, 'dalam', [.55, .55, .57], .8), das = polos(doc, 'dasbor', [.09, .09, .1], .6), P = new Map(), ke = (n, q) => (P.has(n) ? P.get(n) : P.set(n, []).get(n)).push(q);
  const pB = [[[-1,0,0], 1.06], [[0,0,1], -4.98], [[0,0,-1], 4.2], [[0,1,0], .5], [[0,-1,0], -2.75]];
  for (const q of d) { const n = q.nama.split('/')[1]; const b = /^kursi/.test(n) ? jok : n === 'dasbor' ? das : q.bahan?.getName() === 'inter' ? dalam : q.bahan, x = { ...q, bahan: b };
    if (/^(ban|pelek)$/.test(n)) { for (const y of pulau(q, 1e-4)) { const k = kotak([y]); ke(`roda_${k.t[2] < 0 ? 'd' : 'b'}${sisi(k)}`, y); } continue; }
    if (/^kursi/.test(n)) ke('jok', x); else if (n === 'lampu_depan') ke('lampu_dpn', x); else if (n === 'lampu_blkng') ke('lampu_blk', x); else if (n === 'lampu_sein') ke('sein_dpn', x); else if (n === 'plat' || n === 'tapasap') continue;
    else if (n === 'dasbor') pulau(x, 1e-4).forEach((y) => { const k = kotak([y]); ke(k.t[0] > .3 && k.b[1] > 1.35 && Math.abs(k.u[0]-.45) < .14 && k.u[2] < .5 ? 'setir' : 'dasbor', y); });
    else if (/^(bodi|kaca|lis|krum_hitam|daleman|krum)$/.test(n)) { const [a, s] = gunting(x, pB); if (a.idx.length) ke('pintu_dki', a); s.forEach((y) => ke('badan', y)); } else ke('badan', x); }
  return P;
}
function namaSaja(d, doc, k) {
  const P = new Map(), ke = (n, q) => (P.has(n) ? P.get(n) : P.set(n, []).get(n)).push(q);
  if (k !== 'super' && k !== 'kota') cermin(d.filter((q) => kanankan.test(q.nama))); if (k === 'kota') cermin(d.filter((q) => /^body\/body_MODERNHATCH_INT/.test(q.nama)));
  for (const q of d) { if (k === 'kota' && /^body\/body_MODERNHATCH_INT/.test(q.nama)) { for (const x of pulau(q, 1e-4)) { const n = x.idx.length/3; ke(n === 396 ? 'setir' : n === 1540 ? 'badan' : 'jok', x); } continue; }
    if (k === 'kota' && /^headlights/.test(q.nama)) { ke(/GLASS/.test(q.nama) ? 'lampu_dpn' : 'badan', q); continue; }
    ke(umum(q), q); }
  P.delete('buang'); return P;
}
const S = [[/^WheelFrontL|\/WheelFrontL/, 'roda_dki'], [/WheelFrontR/, 'roda_dka'], [/WheelRearL/, 'roda_bki'], [/WheelRearR/, 'roda_bka'], [/SteeringWheel|SteeringEmblem/, 'setir'], [/License/, 'buang'], [/DoorL/, 'pintu_dki'], [/DoorR/, 'pintu_dka'], [/BodyHeadlights/, 'lampu_dpn'], [/BodyTaillights$/, 'lampu_blk'], [/Turnsignals/, 'sein_blk'], [/BodyHood/, 'kap'], [/BodyRearPanels|RearHatch|RearPanels|RearSides|Rearwindow|TaillightsPanels/, 'bagasi'], [/Seats/, 'jok'], [/^.*InteriorDash|SteeringDash/, 'dasbor'], [/Wipers$/, 'buang']];
function superr(d) { const P = new Map(); for (const q of d) { const a = q.nama.split('/'), n = a.length > 1 && /^Wheel/.test(a.at(-2)) ? a.at(-2) : a.at(-1), b = S.find(([r]) => r.test(n))?.[1] ?? 'badan'; if (b === 'buang') continue; (P.get(b) ?? P.set(b, []).get(b)).push(q); } return P; }

/** Luruskan roda depan yang tersimpan dalam posisi berbelok. */
function luruskan(P) { for (const s of ['ki', 'ka']) { const r = P.get(`roda_d${s}`), k = kotak(r), c = k.t; let baik = [9, 0]; for (let g = -45; g <= 45; g += .5) { const a = g*Math.PI/180; let w = 0; for (const q of r) for (let i = 0; i < q.pos.length; i += 9) w = Math.max(w, Math.abs((q.pos[i]-c[0])*Math.cos(a)+(q.pos[i+2]-c[2])*Math.sin(a))); if (w < baik[0]) baik = [w, a]; } const [w, a] = baik; if (Math.abs(a) < .03) continue; const C = Math.cos(a), N = Math.sin(a); petakan(r, ([x, y, z]) => [c[0]+(x-c[0])*C+(z-c[2])*N, y, c[2]-(x-c[0])*N+(z-c[2])*C], ([x, y, z]) => [x*C+z*N, y, -x*N+z*C]); } }
const ENGSEL = (n, k) => /^pintu_.ki/.test(n) ? [k.a[0]+.08, k.t[1], k.a[2]+.03] : /^pintu_.ka/.test(n) ? [k.b[0]-.08, k.t[1], k.a[2]+.03] : n === 'kap' ? [0, k.b[1]-.01, k.b[2]] : n === 'bagasi' ? [0, k.b[1], k.a[2]] : n === 'bagasi_ki' ? [k.a[0], k.t[1], k.t[2]] : n === 'bagasi_ka' ? [k.b[0], k.t[1], k.t[2]] : /^roda|^setir/.test(n) ? k.t : [0, 0, 0];
const RASIO = { super: .42, angkot: .6, bus: .5 };
const KATPOLOS = /^(dust_body|bodycolor|Bodycolor|body|S_Boya|bodi3|Paint 1 Carmine)$/, GELAP = /^(Paint 2 Carmine)$/;
/** Topeng cat pada tekstur gabungan: alpha 1 = dicat, 0.25 = tidak; warna dasar dibuat abu-abu ternormal. */
async function topeng(m, uji, ref) { const t = m.getBaseColorTexture(), { data, info } = await sharp(Buffer.from(t.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true }), o = Buffer.alloc(info.width*info.height*4); for (let i = 0, j = 0; i < data.length; i += 3, j += 4) { const [r, g, b] = [data[i], data[i+1], data[i+2]], w = uji(r, g, b), l = Math.min(255, (r*.3+g*.6+b*.1)/ref*235); o[j] = r*(1-w)+l*w; o[j+1] = g*(1-w)+l*w; o[j+2] = b*(1-w)+l*w; o[j+3] = 64+w*191; } t.setImage(new Uint8Array(await sharp(o, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer())).setMimeType('image/png'); m.setName('catT').setAlphaMode('OPAQUE'); }
const naik = (x, a, b) => Math.max(0, Math.min(1, (x-a)/(b-a)));

const rangkum = {};
for (const nama of pilih.length ? pilih : ['super', 'mpv', 'suv', 'kota', 'angkot', 'pikap', 'truk', 'jip', 'sedan', 'bus']) {
  const { d, doc } = await bakukan(DAFTAR[nama === 'mpv' ? 'suv' : nama]); const P = nama === 'super' ? superr(d) : nama === 'suv' || nama === 'mpv' ? suv(d, doc, nama === 'mpv') : nama === 'angkot' ? angkot(d, doc) : nama === 'bus' ? bus(d, doc) : namaSaja(d, doc, nama);
  luruskan(P); if (nama === 'mesin') continue;
  for (const m of doc.getRoot().listMaterials()) { const n = m.getName(); if (KATPOLOS.test(n)) m.setName('cat'); else if (GELAP.test(n)) m.setName('cat2'); else if (/glass|kaca|Material_326/i.test(n) && !/rim|LIGHT/i.test(n)) m.setName('kaca').setAlphaMode('BLEND'); m.setNormalTexture(/tire|rim|wheel|RO2|RB4|WX220|tier/i.test(n) && nama !== 'super' ? m.getNormalTexture() : null); for (const e of m.listExtensions()) e.dispose(); }
  const cari = (n) => doc.getRoot().listMaterials().find((m) => m.getName() === n);
  if (nama === 'kota') await topeng(cari('MODERNHATCH_body'), (r, g, b) => naik((r+g+b)/3, 120, 165) * (1-naik(Math.max(r,g,b)-Math.min(r,g,b), 40, 70)), 205);
  if (nama === 'jip') await topeng(cari('Body'), (r, g, b) => naik(Math.max(r,g,b)-Math.min(r,g,b), 45, 85), 135);
  const peta = new Map(), info = {}; for (const [n, isi] of P) { const k = kotak(isi), e = ENGSEL(n, k); peta.set(n, { engsel: e, isi }); info[n] = [k.a, k.b].map((v) => v.map((x) => +x.toFixed(2))); }
  const s = kotak([...P.values()].flat()); info.semua = [s.a, s.b].map((v) => v.map((x) => +x.toFixed(2)));
  const f = `${KELUAR}/${nama}.glb`;
  await tulis(doc, peta, f, async (doc) => { await doc.transform(prune({ keepAttributes: false }), dedup(), weld(), ...(RASIO[nama] ? [simplify({ simplifier: MeshoptSimplifier, ratio: RASIO[nama], error: nama === 'angkot' ? .0004 : .0012 })] : []), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [nama === 'kota' || nama === 'jip' ? 1024 : 768, nama === 'kota' || nama === 'jip' ? 1024 : 768], quality: 78 }), prune(), reorder({ encoder: MeshoptEncoder }), quantize({ pattern: /^(NORMAL|TEXCOORD_0)$/ })); doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE }); });
  let tri = 0; for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) tri += p.getIndices().getCount()/3; rangkum[nama] = info; console.log(nama, (statSync(f).size/1024|0)+' KB', tri, 'segitiga |', [...P.keys()].join(' '), '|', info.semua.join(' .. '));
}
const { writeFileSync } = await import('fs'); if (!pilih.length) writeFileSync(`${KELUAR}/ukuran.json`, JSON.stringify(rangkum));
