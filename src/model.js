import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const mats = new Map();
export const mat = (c) => { if (!mats.has(c)) mats.set(c, new THREE.MeshLambertMaterial({ color: c })); return mats.get(c); };
export function mesh(geo, m, x = 0, y = 0, z = 0, p) {
  const o = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m);
  o.position.set(x, y, z); p?.add(o); return o;
}
const bola = new THREE.SphereGeometry(1, 24, 18);
export const elips = (p, m, x, y, z, sx, sy = sx, sz = sx) => { const o = mesh(bola, m, x, y, z, p); o.scale.set(sx, sy, sz); return o; };
export const kotak = (p, m, x, y, z, w, h, d, r = 0.12) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z, p);

// Semua model menghadap -z (arah maju).
function wajah(kepala, z = -0.6) {
  for (const s of [-1, 1]) {
    elips(kepala, '#ffffff', s * 0.23, 0.06, z + 0.04, 0.145, 0.18, 0.07);
    elips(kepala, '#2a1a12', s * 0.22, 0.05, z - 0.02, 0.095, 0.125, 0.05);
    elips(kepala, '#ffffff', s * 0.22 - 0.035, 0.1, z - 0.065, 0.032);
    elips(kepala, '#f58f7c', s * 0.4, -0.16, z + 0.12, 0.1, 0.065, 0.05);
  }
  const senyum = mesh(new THREE.TorusGeometry(0.15, 0.028, 8, 16, Math.PI), '#9c3b2e', 0, -0.13, z + 0.005, kepala);
  senyum.rotation.z = Math.PI;
}

export function pembalap(jenis) {
  const g = new THREE.Group(), kepala = new THREE.Group();
  kepala.position.y = 1.18; g.add(kepala);
  const kulit = '#eab38a';
  const baju = { hasan: '#ffffff', hana: '#8b5fd6', kucing: '#f59e3f', robot: '#9fb4c7' }[jenis];
  elips(g, baju, 0, 0.35, 0, 0.5, 0.58, 0.42);
  for (const s of [-1, 1]) {
    const l = elips(g, baju, s * 0.45, 0.4, -0.28, 0.15, 0.15, 0.38); l.rotation.y = s * 0.35;
    elips(g, jenis === 'kucing' ? '#ffd9a8' : jenis === 'robot' ? '#56697d' : kulit, s * 0.31, 0.38, -0.64, 0.13);
  }
  if (jenis === 'hasan') {
    elips(kepala, kulit, 0, 0, 0, 0.64, 0.6, 0.6); wajah(kepala);
    elips(kepala, '#2b1b14', 0, 0.12, 0.09, 0.65, 0.54, 0.58);
    for (const s of [-1, 1]) elips(kepala, kulit, s * 0.64, -0.03, -0.02, 0.1, 0.14, 0.08);
    mesh(new THREE.CylinderGeometry(0.53, 0.6, 0.42, 28), '#17233f', 0, 0.55, 0.03, kepala);
    mesh(new THREE.CylinderGeometry(0.606, 0.612, 0.09, 28), '#ffc93c', 0, 0.38, 0.03, kepala);
  } else if (jenis === 'hana') {
    elips(kepala, kulit, 0, 0, -0.1, 0.56, 0.56, 0.52); wajah(kepala, -0.61);
    const k = '#ff7fa5';
    elips(kepala, k, 0, 0.09, 0.1, 0.7, 0.7, 0.62);
    const bingkai = mesh(new THREE.TorusGeometry(0.55, 0.11, 12, 32), k, 0, 0.01, -0.33, kepala); bingkai.scale.y = 1.04;
    const kerudung = mesh(new THREE.ConeGeometry(0.76, 0.85, 28, 1), k, 0, -0.62, 0.06, kepala); kerudung.scale.z = 0.82;
    elips(kepala, '#ffc93c', 0.5, 0.36, -0.4, 0.1);
  } else if (jenis === 'kucing') {
    elips(kepala, '#f59e3f', 0, 0, 0, 0.66, 0.56, 0.58); wajah(kepala, -0.57);
    for (const s of [-1, 1]) { const t = mesh(new THREE.ConeGeometry(0.22, 0.4, 4), '#f59e3f', s * 0.38, 0.55, 0, kepala); t.rotation.z = -s * 0.25; }
  } else {
    kotak(kepala, '#c9d6e2', 0, 0, 0, 1.15, 0.95, 1, 0.2); wajah(kepala, -0.52);
    mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.35), '#56697d', 0, 0.6, 0, kepala); elips(kepala, '#ff5d4a', 0, 0.82, 0, 0.13);
  }
  g.userData.kepala = kepala;
  return g;
}

const bayang = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 6, 32, 32, 32);
  g.addColorStop(0, 'rgba(15,25,50,.5)'); g.addColorStop(1, 'rgba(15,25,50,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
})();

const banGeo = new THREE.CylinderGeometry(0.47, 0.47, 0.42, 22).rotateZ(Math.PI / 2);
const velgGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.45, 6).rotateZ(Math.PI / 2);

export function buatKart(jenis, warna) {
  const g = new THREE.Group(), badan = new THREE.Group(), roda = [];
  g.add(badan);
  const cat = new THREE.MeshPhongMaterial({ color: warna, shininess: 70, specular: '#555555' });
  kotak(badan, cat, 0, 0.55, 0.1, 1.7, 0.5, 3, 0.22);
  const hidung = kotak(badan, cat, 0, 0.6, -1.45, 1.25, 0.42, 1.1, 0.2); hidung.rotation.x = -0.12;
  kotak(badan, '#fff8e7', 0, 0.83, -1.2, 0.42, 0.06, 1.2, 0.03);
  kotak(badan, '#22304f', 0, 0.4, -2.02, 2.1, 0.2, 0.42, 0.09);
  for (const s of [-1, 1]) {
    kotak(badan, cat, s * 0.98, 0.52, 0.1, 0.42, 0.42, 1.25, 0.18);
    elips(badan, '#fff3b0', s * 0.42, 0.68, -1.96, 0.16, 0.16, 0.1);
    kotak(badan, '#ff4b3e', s * 0.6, 0.62, 1.6, 0.32, 0.17, 0.08, 0.03);
    kotak(badan, '#22304f', s * 0.62, 1.05, 1.42, 0.12, 0.65, 0.2, 0.05);
    const kn = mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.5, 14).rotateX(Math.PI / 2), '#8b98ab', s * 0.28, 0.42, 1.7, badan);
    kn.name = 'knalpot';
    for (const z of [-1.18, 1.12]) {
      const r = new THREE.Group(); r.position.set(s * 1.08, 0.47, z);
      mesh(banGeo, '#252a36', 0, 0, 0, r); mesh(velgGeo, '#ffd95c', 0, 0, 0, r);
      g.add(r); roda.push(r);
    }
  }
  kotak(badan, cat, 0, 1.4, 1.45, 2, 0.14, 0.6, 0.06);
  kotak(badan, '#22304f', 0, 1.05, 0.92, 0.95, 0.85, 0.24, 0.1);
  const setir = mesh(new THREE.TorusGeometry(0.29, 0.055, 8, 20), '#22304f', 0, 1.13, -0.42, badan); setir.rotation.x = -0.5;
  const p = pembalap(jenis); p.position.set(0, 0.7, 0.3); badan.add(p);

  const api = [];
  for (const s of [-1, 1]) {
    const a = mesh(new THREE.ConeGeometry(0.2, 1.1, 10).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb52e' }), s * 0.28, 0.42, 2.4, badan);
    mesh(new THREE.ConeGeometry(0.1, 0.7, 8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff6c9' }), 0, 0, -0.1, a);
    a.visible = false; api.push(a);
  }
  const b = mesh(new THREE.PlaneGeometry(3.6, 5.2).rotateX(-Math.PI / 2), bayang, 0, 0.04, 0, g); b.renderOrder = 1;
  g.userData = { badan, roda, api, cat, kepala: p.userData.kepala };
  return g;
}
