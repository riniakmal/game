import * as THREE from 'three';
import { Kumpul, satu } from './ciburial.js';
// Orang sederhana: badan satu mesh, dua kaki, dua tangan. Dipakai untuk warga, penumpang, dan pengendara motor.
const kapsul = new THREE.CapsuleGeometry(1, 1, 3, 10), bulat = new THREE.SphereGeometry(1, 14, 10), belah = new THREE.SphereGeometry(1, 14, 8, 0, 6.2832, 0, 1.75), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), geo = new Map();
const KULIT = ['#c98d62', '#b57b52', '#dba67a'], BAJU = ['#d8432f', '#2f7fc1', '#f2c14e', '#ffffff', '#1c8a5a', '#8a4fa3', '#e2701c', '#3b4a5e'], CELANA = ['#2b3446', '#4a4038', '#5a6474', '#1f2a24'];
function bagian(no, helm) {
  const k = `${no}${helm ?? ''}`; if (geo.has(k)) return geo.get(k); const kl = KULIT[no % 3], bj = BAJU[(no * 3) % 8], cl = CELANA[no % 4], hijab = no % 2 === 1, rok = hijab && !helm, B = new Kumpul();
  B.tambah(kapsul, bj, 0, 1.13, 0, 0, [0.2, 0.2, 0.135]); B.kotak(rok ? cl : cl, 0, 0.82, 0, 0.33, 0.16, 0.22); if (rok) B.tambah(new THREE.CylinderGeometry(0.17, 0.25, 0.62, 12), cl, 0, 0.55, 0); B.tambah(new THREE.CylinderGeometry(0.055, 0.06, 0.12, 8), kl, 0, 1.44, 0); B.tambah(bulat, kl, 0, 1.58, 0, 0, [0.105, 0.13, 0.115]); for (const s of [-1, 1]) B.tambah(bulat, '#1c1714', s * 0.04, 1.59, -0.108, 0, 0.013);
  if (helm) { B.tambah(belah, helm, 0, 1.6, 0.01, 0, [0.155, 0.17, 0.17]); B.kotak('#232a33', 0, 1.555, -0.15, 0.2, 0.09, 0.03); } else if (hijab) { const w = BAJU[(no * 5 + 2) % 8]; B.tambah(bulat, w, 0, 1.6, 0.03, 0, [0.13, 0.15, 0.13]); B.tambah(new THREE.CylinderGeometry(0.1, 0.2, 0.24, 12), w, 0, 1.42, 0.02); } else if (no % 6 === 0) B.tambah(new THREE.CylinderGeometry(0.105, 0.112, 0.09, 14), '#1a1d22', 0, 1.69, 0.01); else B.tambah(belah, '#231a15', 0, 1.6, 0.02, 0, [0.118, 0.125, 0.122]);
  const kaki = new Kumpul().tambah(kapsul, cl, 0, -0.36, 0, 0, [0.075, 0.24, 0.085]).kotak('#3a2d24', 0, -0.83, -0.04, 0.1, 0.08, 0.25), tangan = new Kumpul().tambah(kapsul, bj, 0, -0.15, 0, 0, [0.052, 0.11, 0.055]).tambah(kapsul, kl, 0, -0.42, 0, 0, [0.042, 0.1, 0.042]);
  const h = [B.geo(), kaki.geo(), tangan.geo()]; geo.set(k, h); return h;
}
/** Kaki dua ruas untuk posisi duduk di motor. */
export function buatOrang(no, { helm, duduk } = {}) {
  const [b, k, t] = bagian(no, helm), g = new THREE.Group(), m = (q, x, y) => { const o = new THREE.Mesh(q, mat); o.castShadow = true; o.position.set(x, y, 0); g.add(o); return o; }; const badan = m(b, 0, 0), kaki = [-1, 1].map((s) => m(k, s * 0.085, 0.86)), tangan = [-1, 1].map((s) => m(t, s * 0.235, 1.33));
  if (duduk) { kaki.forEach((o) => g.remove(o)); const cl = CELANA[no % 4], q = new Kumpul(); for (const s of [-1, 1]) { const paha = new THREE.CapsuleGeometry(0.08, 0.36, 3, 8).rotateX(-1.25).translate(s * 0.15, 0.83, -0.2), betis = new THREE.CapsuleGeometry(0.06, 0.34, 3, 8).rotateX(0.28).translate(s * 0.17, 0.52, -0.33); q.tambah(paha, cl).tambah(betis, cl).tambah(satu, '#241d18', s * 0.17, 0.3, -0.33, 0, [0.1, 0.09, 0.27]); } const o = new THREE.Mesh(q.geo(), mat); o.castShadow = true; g.add(o); }
  Object.assign(g.userData, { badan, kaki, tangan, no }); return g;
}
/** Pengendara motor: badan condong, kedua tangan sampai ke gagang setang (koordinat motor). */
export function buatPengendara(no, k, { helm = '#1c8a5a', hijab } = {}) {
  const g = buatOrang(no, { helm, duduk: true }), { badan, tangan } = g.userData, p = new THREE.Group(), [y, z] = k.duduk; g.position.set(0, y, z); p.position.set(0, 0.8, 0); g.add(p); badan.position.y = -0.8; p.add(badan); if (hijab) { const q = new Kumpul().tambah(new THREE.CylinderGeometry(0.09, 0.2, 0.26, 12), hijab, 0, 1.42, 0.02), o = new THREE.Mesh(q.geo(), mat); o.position.y = -0.8; p.add(o); } p.rotation.x = -(k.tunduk ?? 0.1); g.updateMatrixWorld(true);
  const [px, py, pz] = k.pegang; tangan.forEach((o, i) => { const s = i ? 1 : -1, b = new THREE.Vector3(s * 0.215, 0.53, 0).applyMatrix4(p.matrix), t = new THREE.Vector3(s * px, py - y, pz - z), a = t.clone().sub(b); o.position.copy(b); o.scale.y = a.length() / 0.56; o.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), a.normalize()); }); g.userData.atas = p; return g;
}
export function langkahkan(g, f, k = 1) { const { kaki, tangan } = g.userData, s = Math.sin(f) * 0.55 * k; kaki[0].rotation.x = s; kaki[1].rotation.x = -s; tangan[0].rotation.x = -s * 0.8; tangan[1].rotation.x = s * 0.8; tangan[1].rotation.z = 0; g.userData.badan.position.y = Math.abs(Math.cos(f)) * 0.03 * k; }
export function lambai(g, t) { const { tangan } = g.userData; tangan[1].rotation.x = 0; tangan[1].rotation.z = 2.6 + Math.sin(t * 9) * 0.35; }

/** Warga yang berjalan di tepi jalan sekitar pemain; selalu menyingkir dari kendaraan. */
export class Warga {
  constructor(scene, D, n = 12) { this.D = D; this.list = Array.from({ length: n }, (_, i) => { const o = buatOrang(i * 5 + 1); o.visible = false; scene.add(o); return { o, f: i, v: 0.9 + (i % 4) * 0.16, sisi: i % 2 ? 1 : -1, geser: 0 }; }); }
  taruh(w, x, z, r0, r1) { const { sx, sz, tetangga, N } = this.D.P; for (let k = 0; k < 40; k++) { const i = Math.floor(Math.random() * N), d = Math.hypot(sx[i] - x, sz[i] - z); if (d < r0 || d > r1) continue; const t = tetangga[i][Math.floor(Math.random() * tetangga[i].length)]; Object.assign(w, { a: i, b: t.k, l: t.l, hw: t.j.w / 2, s: 0, geser: 0, ada: true }); w.o.visible = true; return; } }
  langkah(dt, x, z, vx, vz, t) {
    const { sx, sz, tetangga } = this.D.P, laju = Math.hypot(vx, vz); this.dekat ??= []; if ((this.tc = (this.tc ?? 0) - dt) < 0) { this.tc = 0.5; const { N } = this.D.P; if (Math.hypot(x - (this.cx ?? 1e9), z - (this.cz ?? 1e9)) > 40) { this.cx = x; this.cz = z; this.dekat = []; for (let i = 0; i < N; i++) if (Math.hypot(sx[i] - x, sz[i] - z) < 150) this.dekat.push(i); } }
    for (const w of this.list) {
      const p = w.o.position; if (!w.ada || Math.hypot(p.x - x, p.z - z) > 170) { w.ada = false; w.o.visible = false; if (this.dekat.length && Math.random() < dt * 3) { const i = this.dekat[Math.floor(Math.random() * this.dekat.length)], e = tetangga[i][0], d = Math.hypot(sx[i] - x, sz[i] - z); if (d > (this.mulai ? 45 : 12)) { Object.assign(w, { a: i, b: e.k, l: e.l, hw: e.j.w / 2, s: 0, geser: 0, ada: true }); w.o.visible = true; } } if (!w.ada) continue; }
      const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), datang = d < 4 + laju * 0.9 && laju > 1 && dx * vx + dz * vz > -1; w.geser += ((datang ? 1.7 : 0) - w.geser) * (1 - Math.exp(-5 * dt)); if (this.sapa > t && d < 25) w.sapa = t + 1.6; const diam = datang || w.sapa > t; if (!diam) w.s += w.v * dt;
      if (w.s >= w.l) { w.s -= w.l; const q = tetangga[w.b], pl = q.filter((e) => e.k !== w.a), e = pl.length ? pl[Math.floor(Math.random() * pl.length)] : q[0]; w.a = w.b; w.b = e.k; w.l = e.l; w.hw = e.j.w / 2; }
      const ax = sx[w.a], az = sz[w.a], ux = (sx[w.b] - ax) / w.l, uz = (sz[w.b] - az) / w.l, o = (w.hw + 0.35 + w.geser) * w.sisi; let tx = ax + ux * w.s + uz * o, tz = az + uz * w.s - ux * o; const k = p.lengthSq() && Math.hypot(tx - p.x, tz - p.z) < 6 ? 1 - Math.exp(-6 * dt) : 1; p.x += (tx - p.x) * k; p.z += (tz - p.z) * k; const e = Math.hypot(p.x - x, p.z - z); if (e < 1.5 && e > 0.01) { p.x = x + (p.x - x) / e * 1.5; p.z = z + (p.z - z) / e * 1.5; } p.y = this.D.tinggi(p.x, p.z);
      const hadap = diam ? Math.atan2(-(x - p.x), -(z - p.z)) : Math.atan2(-ux, -uz); w.o.rotation.y += Math.atan2(Math.sin(hadap - w.o.rotation.y), Math.cos(hadap - w.o.rotation.y)) * (1 - Math.exp(-7 * dt)); if (w.sapa > t) { langkahkan(w.o, 0, 0); lambai(w.o, t); } else { w.f += dt * w.v * 5.2 * (diam ? 0 : 1); langkahkan(w.o, w.f, diam ? 0 : 1); }
    } this.mulai = true;
  }
}
