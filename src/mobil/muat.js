import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const pemuat = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), simpan = new Map();
const ambil = (id) => { if (!simpan.has(id)) { const p = pemuat.loadAsync(`${import.meta.env.BASE_URL}mobil/${id}.glb`); p.catch(() => simpan.delete(id)); simpan.set(id, p); } return simpan.get(id); };
let ruang; export const pantulan = (r) => (ruang ??= new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture);

/** Cat pada tekstur gabungan: alpha tekstur = topeng (1 dicat, 0,25 tidak). */
function bertopeng(m) {
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `vec4 tx = texture2D( map, vMapUv ); float tp = smoothstep( 0.35, 0.9, tx.a ); diffuseColor.rgb = tx.rgb * mix( vec3( 1.0 ), diffuse, tp );`).replace('#include <opaque_fragment>', 'diffuseColor.a = 1.0;\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'topeng'; return m;
}
function tulisan(teks, warna, latar, w, h, pelat) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const x = c.getContext('2d');
  if (latar) { x.fillStyle = latar; x.fillRect(0, 0, c.width, c.height); } if (pelat) { x.strokeStyle = warna; x.lineWidth = 8; x.strokeRect(9, 9, c.width - 18, c.height - 18); }
  x.fillStyle = warna; x.textAlign = 'center'; x.textBaseline = 'middle'; let px = c.height * 0.86; do { px -= 2; x.font = `800 ${px}px "Baloo 2", sans-serif`; } while (x.measureText(teks).width > c.width * 0.9); x.fillText(teks, c.width / 2, c.height * 0.56);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const sinar = new THREE.Raycaster(), V = (...a) => new THREE.Vector3(...a);
function tempel(g, bagian, w, h, asal, arah, tex, badge) {
  g.updateMatrixWorld(true); sinar.set(asal, arah); const kena = sinar.intersectObjects(bagian, true).find((k) => k.object.material.name !== 'kaca' || badge); if (!kena) return null;
  const n = kena.face.normal.clone().transformDirection(kena.object.matrixWorld); if (n.dot(arah) > 0) n.negate(); if (Math.abs(n.dot(arah)) < 0.55) n.copy(arah).negate();
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, transparent: true, alphaTest: 0.05, polygonOffset: true, polygonOffsetFactor: -4 })); o.position.copy(kena.point).addScaledVector(n, 0.014); o.lookAt(o.position.clone().add(n)); g.add(o); let induk = kena.object; while (induk.parent && induk.parent !== g) induk = induk.parent; induk.attach(o); return o;
}

function kanvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const meter = () => kanvas(384, 148, (x) => { x.fillStyle = '#0c0f13'; x.fillRect(0, 0, 384, 148); for (const [cx, n, j] of [[92, 8, 0.7], [292, 10, 0.5]]) { x.strokeStyle = '#dfe8ee'; x.lineWidth = 3; x.beginPath(); x.arc(cx, 80, 60, 2.6, 6.82); x.stroke(); for (let i = 0; i <= n; i++) { const a = 2.6 + 4.22 * i / n; x.beginPath(); x.moveTo(cx + Math.cos(a) * 58, 80 + Math.sin(a) * 58); x.lineTo(cx + Math.cos(a) * 46, 80 + Math.sin(a) * 46); x.stroke(); } x.strokeStyle = '#ff5a3c'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx, 80); x.lineTo(cx + Math.cos(2.6 + j) * 48, 80 + Math.sin(2.6 + j) * 48); x.stroke(); } x.fillStyle = '#6fe3a1'; x.fillRect(182, 98, 20, 8); });
const layar = () => kanvas(320, 192, (x) => { x.fillStyle = '#123a52'; x.fillRect(0, 0, 320, 192); x.strokeStyle = '#3d7f9f'; x.lineWidth = 12; for (const [a, b, c, d] of [[0, 60, 320, 40], [70, 0, 110, 192], [230, 0, 210, 192], [0, 140, 320, 150]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); } x.strokeStyle = '#ffd23f'; x.lineWidth = 9; x.beginPath(); x.moveTo(104, 192); x.lineTo(98, 146); x.lineTo(214, 149); x.lineTo(222, 46); x.stroke(); x.fillStyle = '#ff5a3c'; x.beginPath(); x.arc(222, 46, 12, 0, 7); x.fill(); });
function setirBaru(x, y, z, r, miring) {
  const o = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.6 }); o.name = 'setir'; o.position.set(x, y, z); o.rotation.x = miring; const a = (g) => { const q = new THREE.Mesh(g, m); q.castShadow = true; o.add(q); return q; };
  a(new THREE.TorusGeometry(r, 0.017, 10, 40)); a(new THREE.CylinderGeometry(0.06, 0.07, 0.05, 20).rotateX(Math.PI / 2)); for (const s of [0, 2.2, -2.2]) { const q = a(new THREE.BoxGeometry(0.035, r, 0.018)); q.position.set(Math.sin(s) * r / 2, -Math.cos(s) * r / 2, 0); q.rotation.z = s; } const t = a(new THREE.CylinderGeometry(0.03, 0.035, 0.4, 12).rotateX(Math.PI / 2)); t.position.z = -0.2; return o;
}

/** Muat satu mobil siap main. Mengembalikan Group dengan userData: { bagian, lampu, cat, bahan, mata, ukuran }. */
export async function muatMobil(k, warna = k.cat) {
  const [asal, mes] = await Promise.all([ambil(k.id), k.mesin ? ambil('sedan') : null]); const g = new THREE.Group(), bagian = {}, bahan = new Map(), cat = [];
  const pakai = (m, roda) => {
    const kunci = m.uuid + (roda ? 'r' : ''); if (bahan.has(kunci)) return bahan.get(kunci); let b; const n = m.name;
    if (n === 'cat' || n === 'Lamp.001' || (n === 'catT' && !roda)) { b = new THREE.MeshPhysicalMaterial({ name: 'cat', color: warna, map: m.map, metalness: 0.25, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.05, side: THREE.DoubleSide }); if (m.map) bertopeng(b); if (k.id === 'bebek') Object.assign(b, { metalness: 0, roughness: 0.6, clearcoat: 0.2, clearcoatRoughness: 0.3 }); cat.push(b); }
    else if (n === 'kaca') b = new THREE.MeshStandardMaterial({ name: 'kaca', color: '#8fa5ad', transparent: true, opacity: 0.3, roughness: 0.04, metalness: 0.1, envMapIntensity: 1.4, side: THREE.DoubleSide, depthWrite: false });
    else { b = m.clone(); if (n === 'catT') { b.metalness = 0.35; b.roughness = 0.55; b.metalnessMap = b.roughnessMap = null; } if (/interior/i.test(n) && m.map) { b.color.setScalar(2.1); b.metalness = 0; b.metalnessMap = null; b.roughness = 0.8; } if (n === 'cat2') { b.metalness = 0.6; b.roughness = 0.3; } if (/headlight|lights|LIGHT/i.test(n) && b.transparent) b.opacity = Math.max(b.opacity, 0.6); }
    b.name = b.name || n; bahan.set(kunci, b); return b;
  };
  const pasang = (n, nama, roda) => { const o = n.clone(true); o.name = nama; o.traverse((x) => { if (x.isMesh) { x.material = pakai(x.material, roda); x.castShadow = x.material.name !== 'kaca' && !/^(jok|dasbor|setir|mesin)/.test(nama); x.receiveShadow = true; x.userData.bagian = nama; } }); return o; };
  for (const n of [...asal.scene.children]) { const o = pasang(n, n.name, n.name.startsWith('roda')); bagian[n.name] = o; g.add(o); }
  if (mes) { const o = pasang(mes.scene.children.find((x) => x.name === 'mesin'), 'mesin'); o.position.add(V(...k.mesin)); bagian.mesin = o; g.add(o); }
  for (const [n, [x, y, z]] of Object.entries(k.engsel ?? {})) { const o = bagian[n]; if (!o) continue; const p = new THREE.Group(); p.name = n; p.position.set(x, y, z); g.add(p); p.attach(o); bagian[n] = p; }
  if (k.setirBaru) { const o = setirBaru(...k.setirBaru); o.traverse((x) => { if (x.isMesh) { bahan.set(x.material.uuid, x.material); x.userData.bagian = 'setir'; } }); bagian.setir = o; g.add(o); }
  // Lampu: bahan sendiri supaya bisa menyala tanpa memengaruhi bagian lain.
  const lampu = {}; for (const [n, w] of [['lampu_dpn', '#fff3cf'], ['lampu_blk', '#ff1a10'], ['sein_dpn', '#ff9a1a'], ['sein_blk', '#ff9a1a']]) { lampu[n] = []; bagian[n]?.traverse((o) => { if (!o.isMesh) return; o.material = k.id === 'bebek' ? new THREE.MeshStandardMaterial({ map: o.material.map, color: n === 'lampu_blk' ? '#ff5a4a' : '#ffffff', roughness: 0.3 }) : o.material.clone(); o.material.emissive = new THREE.Color(w); o.material.emissiveMap = null; o.material.emissiveIntensity = 0; lampu[n].push(o.material); }); }
  const kotak = new THREE.Box3().setFromObject(g), u = kotak.getSize(V()), badan = Object.values(bagian).filter((o) => !/^(roda|setir|jok|dasbor|mesin)/.test(o.name));
  const pl = tulisan(k.nomor, k.kuning ? '#111111' : '#111111', k.kuning ? '#ffc400' : '#f6f6f2', 0.43, 0.14, true);
  const [lp, tp] = k.motor ? [0.26, 0.1] : [0.43, 0.14]; for (const [t, d] of [[k.pd, 1], [k.pb, -1]]) { if (!t) continue; const o = tempel(g, badan, lp, tp, V(t[0], t[1], -9 * d), V(0, 0, d), pl); if (o) o.userData.bagian = 'pelat'; }
  for (const [teks, x, y, sisi, w, h, warnaT, latar] of k.stiker ?? []) { const s = { depan: [V(x, y, -9), V(0, 0, 1)], kiri: [V(-9, y, x), V(1, 0, 0)], kanan: [V(9, y, x), V(-1, 0, 0)] }[sisi]; const o = tempel(g, badan, w, h, ...s, tulisan(teks, warnaT, latar, w, h), true); if (o) o.userData.bagian = 'badan'; }
  if (k.krom) { const kr = new THREE.MeshStandardMaterial({ name: 'krom', color: '#e9eef2', metalness: 1, roughness: 0.12 }); for (const [y, w] of [[0.915, 0.66], [0.86, 0.62], [0.805, 0.58]]) { sinar.set(V(0, y, -9), V(0, 0, 1)); g.updateMatrixWorld(true); const h = sinar.intersectObjects(badan, true)[0]; if (!h) continue; const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.022, 0.03), kr); b.position.copy(h.point); b.position.z += 0.004; b.userData.bagian = 'badan'; g.add(b); bagian.badan.attach(b); } }
  if (k.motor) { bagian.roda_bka = bagian.roda_bki; if (k.id === 'bebek') bagian.setir.attach(bagian.lampu_dpn); }
  const s = k.setir ? V(...k.setir) : bagian.setir ? bagian.setir.position.clone() : V(0.35, 1.05, -0.6), atap = kotak.max.y;
  const mata = k.mata ? V(...k.mata) : V(s.x, Math.min(s.y + 0.27, atap - 0.2), s.z + 0.52), mataB = k.mataBelakang ? V(...k.mataBelakang) : k.belakang == null ? null : V(-s.x * 0.15, Math.min(mata.y + 0.02, atap - 0.2), k.belakang);
  if (k.panel) { // jarum meter di balik setir dan layar di tengah dasbor
    const lawan = Object.entries(bagian).filter(([n]) => !/^(setir|jok|pintu|kap|mesin)/.test(n)).map(([, o]) => o), taruh = (x, y, z, w, h, t) => { g.updateMatrixWorld(true); const arah = V(x, y, z).sub(mata).normalize(); sinar.set(mata, arah); const kena = sinar.intersectObjects(lawan, true).find((q) => q.object.material.name !== 'kaca'); if (!kena) return; const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.3 }), o = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), ['', '', '', '', m, ''].map((q) => q || new THREE.MeshStandardMaterial({ color: '#15171a', roughness: 0.5 }))); o.position.copy(kena.point).addScaledVector(arah, -0.02); o.lookAt(mata.x * 0.6 + x * 0.4, mata.y, mata.z); o.userData.bagian = 'dasbor'; g.add(o); o.material.forEach((q) => bahan.set(q.uuid, q)); };
    const [jx, jy, jz, lx, ly, lz] = k.panel; taruh(s.x + jx, s.y + jy, s.z + jz, 0.3, 0.115, meter()); if (lx != null) taruh(lx, s.y + ly, s.z + lz, 0.25, 0.15, layar());
  }
  g.userData = { data: k, bagian, lampu, cat, bahan, mata, mataB, ukuran: u, kotak, roda: Object.keys(bagian).filter((n) => n.startsWith('roda') && !(k.motor && n === 'roda_bka')).map((n) => bagian[n]), jariRoda: new THREE.Box3().setFromObject(bagian.roda_bki).getSize(V()).y / 2, sumbu: [bagian.roda_dki.position.z, bagian.roda_bki.position.z] }; return g;
}
export function buangMobil(g) { g.parent?.remove(g); g.userData.bahan.forEach((m) => m.dispose()); g.traverse((o) => { if (o.isMesh && o.userData.milik) o.geometry.dispose(); }); }
/** Nyalakan/matikan kelompok lampu. */
export const nyalakan = (g, n, v) => g.userData.lampu[n].forEach((m) => (m.emissiveIntensity = v));
/** Posisi buka 0..1 untuk pintu, kap, dan bagasi. */
export function bukaBagian(g, n, v) {
  const o = g.userData.bagian[n], m = g.userData.data.gerak[n]; if (!o || !m) return; o.userData.awal ??= o.position.clone(); const e = v * v * (3 - 2 * v);
  if (m[0] === 'geser') { o.position.x = o.userData.awal.x + m[1] * Math.min(1, v * 4); o.position.z = o.userData.awal.z + m[2] * Math.max(0, (v - 0.2) / 0.8); }
  else if (m[0] === 'samping') { const c = g.userData.kotakBagasi ??= new THREE.Box3().setFromObject(o).getSize(V()).x / 2; o.rotation.y = m[1] * e; o.position.x = o.userData.awal.x + c * (1 - Math.cos(m[1] * e)); o.position.z = o.userData.awal.z + c * Math.sin(m[1] * e); }
  else o.rotation[m[0]] = m[1] * e;
}
export const bisaDibuka = (g) => Object.keys(g.userData.data.gerak).filter((n) => g.userData.bagian[n]);
