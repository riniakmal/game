import * as THREE from 'three';
import { mat, mesh } from './model.js';

// Bumi melengkung: titik yang jauh diturunkan sedikit di vertex shader. Mode mobil memakai FogExp2 supaya tetap datar.
THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace(
  'gl_Position = projectionMatrix * mvPosition;',
  '#ifndef FOG_EXP2\n\tif (projectionMatrix[3][3] == 0.0) mvPosition.y -= mvPosition.z * mvPosition.z * 0.00055;\n\t#endif\n\tgl_Position = projectionMatrix * mvPosition;');

export const PANJANG = 90, N = 3, LEBAR = 11;
const acak = (a, b) => a + Math.random() * (b - a);

function instans(p, geo, warna, titik) {
  const m = new THREE.InstancedMesh(geo, mat(warna), titik.length), o = new THREE.Object3D();
  titik.forEach((t, i) => { o.position.set(t.x, t.y, t.z); o.scale.setScalar(t.s ?? 1); if (t.sy) o.scale.y = t.sy; o.rotation.y = t.r ?? 0; o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.frustumCulled = false; p.add(m);
}
const balok = (p, c, x, y, z, w, h, d) => mesh(new THREE.BoxGeometry(w, h, d), c, x, y, z, p);

function masjid() {
  const g = new THREE.Group();
  balok(g, '#fffaf0', 0, 2.4, 0, 9, 4.8, 8); balok(g, '#17a697', 0, 4.95, 0, 9.6, 0.4, 8.6);
  mesh(new THREE.SphereGeometry(2.7, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), '#ffc93c', 0, 5.1, 0, g);
  mesh(new THREE.ConeGeometry(0.22, 1.5, 8), '#ffc93c', 0, 8.3, 0, g);
  for (const s of [-1, 1]) {
    mesh(new THREE.CylinderGeometry(0.75, 0.9, 10, 12), '#fffaf0', s * 5.8, 5, 3, g);
    mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.35, 12), '#17a697', s * 5.8, 8.2, 3, g);
    mesh(new THREE.ConeGeometry(1.05, 2.2, 12), '#17a697', s * 5.8, 11.1, 3, g);
  }
  for (const x of [-2.8, 0, 2.8]) {
    balok(g, '#0f6f68', x, 1.5, 4.02, 1.5, 3, 0.1);
    mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 18).rotateX(Math.PI / 2), '#0f6f68', x, 3, 4.02, g);
  }
  return g;
}
function rumah(dinding, atap) {
  const g = new THREE.Group();
  balok(g, dinding, 0, 1.7, 0, 5, 3.4, 4.6);
  mesh(new THREE.ConeGeometry(4.2, 2.6, 4).rotateY(Math.PI / 4), atap, 0, 4.7, 0, g);
  balok(g, '#7a4a2b', 0, 1.1, 2.32, 1.1, 2.2, 0.1);
  for (const s of [-1, 1]) balok(g, '#8fdcf5', s * 1.6, 1.9, 2.32, 1, 1, 0.1);
  return g;
}

function potongan(i) {
  const g = new THREE.Group();
  const datar = (w, y, c) => { const o = mesh(new THREE.PlaneGeometry(w, PANJANG, 1, 18).rotateX(-Math.PI / 2), c, 0, y, 0, g); o.frustumCulled = false; return o; };
  datar(260, -0.06, i % 2 ? '#7ed957' : '#78d251'); datar(LEBAR * 2 + 4, -0.03, '#f3dca2'); datar(LEBAR * 2, 0, '#5b6480');

  const garis = [], merah = [], putih = [];
  for (let z = -PANJANG / 2; z < PANJANG / 2; z += 9) for (const x of [-6.3, -2.1, 2.1, 6.3]) garis.push({ x, y: 0.02, z: z + 3 });
  for (let k = 0; k < PANJANG / 3; k++) for (const s of [-1, 1]) (k % 2 ? merah : putih).push({ x: s * LEBAR, y: 0.12, z: -PANJANG / 2 + k * 3 + 1.5 });
  instans(g, new THREE.BoxGeometry(0.22, 0.03, 3.6), '#ffffff', garis);
  const tepi = new THREE.BoxGeometry(0.7, 0.3, 3); instans(g, tepi, '#ff5d4a', merah); instans(g, tepi, '#ffffff', putih);

  const besar = [masjid(), rumah('#ffe1b8', '#ff7a4f'), rumah('#cdeefd', '#5a7be0')][i];
  besar.position.set(i % 2 ? 21 : -23, 0, -8); besar.rotation.y = i % 2 ? -0.7 : 0.7; g.add(besar);

  const batang = [], daun1 = [], daun2 = [], cemara = [], semak = [], bunga = [];
  for (let k = 0; k < 26; k++) {
    const s = k % 2 ? 1 : -1, x = s * acak(15, 55), z = -PANJANG / 2 + (k + 0.5) * PANJANG / 26, u = acak(0.85, 1.5);
    if (Math.sign(besar.position.x) === s && Math.abs(z + 8) < 13 && Math.abs(x) < 34) continue;
    batang.push({ x, y: 1.1 * u, z, s: u });
    if (k % 5 < 3) { daun1.push({ x, y: 3.4 * u, z, s: 1.75 * u, r: k }); daun2.push({ x: x + 0.8 * u, y: 4.5 * u, z: z + 0.2, s: 1.15 * u, r: k }); }
    else cemara.push({ x, y: 4 * u, z, s: u, r: k });
  }
  for (let k = 0; k < 22; k++) { const s = k % 2 ? 1 : -1; semak.push({ x: s * acak(14, 30), y: 0.3, z: acak(-44, 44), s: acak(0.5, 1), r: k }); bunga.push({ x: s * acak(13.5, 20), y: 0.35, z: acak(-44, 44), s: acak(0.18, 0.3) }); }
  const ico = new THREE.IcosahedronGeometry(1, 1);
  instans(g, new THREE.CylinderGeometry(0.28, 0.4, 2.4, 7), '#9a6236', batang);
  instans(g, ico, '#35b04a', daun1); instans(g, ico, '#5fcf50', daun2);
  instans(g, new THREE.ConeGeometry(1.7, 5, 8), '#1f9a63', cemara);
  instans(g, ico, '#4fc04a', semak); instans(g, ico, ['#ff7fa5', '#ffd23f', '#ffffff'][i], bunga);
  return g;
}

export function buatDunia(scene) {
  const langit = new THREE.Color('#8edcff');
  scene.background = langit; scene.fog = new THREE.Fog(langit, 75, 175);
  scene.add(new THREE.HemisphereLight('#f4fbff', '#9ccf7a', 2.1));
  const m = new THREE.DirectionalLight('#fff1d0', 2.2); m.position.set(-6, 12, 9); scene.add(m);
  const bagian = Array.from({ length: N }, (_, i) => { const p = potongan(i); scene.add(p); return p; });

  const jauh = new THREE.Group(); scene.add(jauh);
  const bukit = new THREE.SphereGeometry(1, 20, 12), kabut = (c) => new THREE.MeshLambertMaterial({ color: c, fog: false });
  [[-75, 34, 26, '#8ad4a0'], [-30, 30, 17, '#a3dfae'], [28, 36, 20, '#93d9a6'], [80, 40, 30, '#84cf9c']].forEach(([x, w, h, c]) => mesh(bukit, kabut(c), x, 1, -165, jauh).scale.set(w, h, 10));
  const putih = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), awan = [];
  for (let i = 0; i < 7; i++) {
    const a = new THREE.Group(); a.position.set(-90 + i * 30, 40 + (i * 7) % 13, -140);
    [[0, 0, 5], [5, -1, 3.6], [-5, -1, 3.8], [2, 2, 3.8]].forEach(([x, y, s]) => mesh(bukit, putih, x, y, 0, a).scale.set(s, s * 0.7, 2));
    jauh.add(a); awan.push(a);
  }
  return {
    perbarui(jarak, dt) {
      const total = PANJANG * N;
      bagian.forEach((p, i) => { p.position.z = ((((jarak + 60 - i * PANJANG) % total) + total) % total) - total + 60; });
      for (const a of awan) { a.position.x += dt * 0.8; if (a.position.x > 120) a.position.x = -120; }
    },
  };
}
