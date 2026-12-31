import * as THREE from 'three';
import { sikapNaik } from './manusia.js';
// Warga, penumpang, dan pengendara. Bentuk dan gerakannya dari manusia.js.
const BAJU = ['#d8432f', '#2f7fc1', '#e2b14e', '#f1efe8', '#1c8a5a', '#8a4fa3', '#d8702c', '#4b5a6e'], KERUDUNG = ['#f1e6d4', '#7fb7b0', '#d9a3ab', '#4a5f86', '#e8c98a', '#8a5a7a'], DEWASA = ['jaket', 'kardigan', 'kaus', 'gamis', 'kemeja', 'blazer', 'jaketkain', 'rajut', 'bapak', 'hoodie'], KECIL = ['hasan', 'hana', 'budi'];
const rupa = (no, anak) => { const tokoh = (anak ? KECIL : DEWASA)[no % (anak ? 3 : 10)]; return { tokoh, baju: tokoh === 'jaketkain' ? null : anak ? '#f4f4f0' : BAJU[(no * 3 + 1) % 8], kerudung: anak ? '#f7f7f4' : KERUDUNG[(no * 5) % 6], tinggi: anak ? 0.84 + (no % 5) * 0.03 : 0.93 + (no % 6) * 0.018 }; };
/** Orang yang letaknya mengikuti Object3D biasa (hadap -z), supaya mudah dipakai misi. */
export function buatOrang(O, no, { anak, ...lain } = {}) { const g = new THREE.Object3D(), o = O.baru({ ...rupa(no, anak), ...lain }); g.userData.no = no; g.userData.o = o; if (o) o.obj = g; g.removeFromParent = () => { O.lepas(o); return g; }; return g; }
export function langkahkan(g, f, k = 1) { const o = g.userData.o; if (!o) return; o.laju = k ? 1.6 : 0; o.main(k ? 'langkah' : 'diam'); }
export function lambai(g) { g.userData.o?.main('lambai'); }

/** Sikap di atas motor k (bonceng = di jok belakang). */
export function sikapMotor(k, bonceng) { const [y, z] = bonceng ? k.boncengan : k.duduk, [px, py, pz] = k.pegang; return sikapNaik({ duduk: [0, 0.8 + y, -z], condong: bonceng ? 0.05 : (k.tunduk ?? 0.1) * 0.9, setang: (s) => (bonceng ? [s ? -0.17 : 0.17, 0.98 + y, -z + 0.34] : [(s ? -px : px) * 0.84, py + 0.02, -pz - 0.05]), kaki: (s) => [s ? -0.19 : 0.19, bonceng ? 0.44 : 0.38, -z + (bonceng ? 0.18 : 0.2)] }); }
/** Sikap duduk di mobil: mata = letak mata di dalam mobil, setir = letak setir (hanya sopir). */
export function sikapMobil(mata, setir, anak) { const x = -mata.x, y = mata.y - (anak ? 0.52 : 0.66), z = -mata.z - 0.06; return sikapNaik({ duduk: [x, y, z], condong: -0.08, setang: (s) => (setir ? [-setir.x + (s ? -0.15 : 0.15), setir.y + 0.03, -setir.z - 0.03] : [x + (s ? -0.12 : 0.12), y + 0.12, z + 0.26]), kaki: (s) => [x + (s ? -0.12 : 0.12), y - 0.26, z + (anak ? 0.52 : 0.62)] }); }

/** Warga yang berjalan di tepi jalan sekitar pemain; selalu menyingkir dari kendaraan. */
export class Warga {
  constructor(O, D, n = 14) { this.D = D; this.O = O; this.list = Array.from({ length: n }, (_, i) => { const anak = i % 5 === 4, o = O.baru({ ...rupa(i * 7 + 1, anak), ...(anak ? { baju: BAJU[i % 8], kerudung: KERUDUNG[i % 6] } : {}) }); o.tampil = false; return { o, p: new THREE.Vector3(), v: 0.95 + (i % 4) * 0.14, sisi: i % 2 ? 1 : -1, geser: 0 }; }); }
  langkah(dt, x, z, vx, vz, t) {
    const { sx, sz, tetangga } = this.D.P, laju = Math.hypot(vx, vz); this.dekat ??= []; if ((this.tc = (this.tc ?? 0) - dt) < 0) { this.tc = 0.5; const { N } = this.D.P; if (Math.hypot(x - (this.cx ?? 1e9), z - (this.cz ?? 1e9)) > 30) { this.cx = x; this.cz = z; this.dekat = []; for (let i = 0; i < N; i++) if (Math.hypot(sx[i] - x, sz[i] - z) < 95) this.dekat.push(i); } }
    for (const w of this.list) {
      const { o, p } = w; if (!w.ada || Math.hypot(p.x - x, p.z - z) > 110) { w.ada = false; o.tampil = false; if (this.dekat.length && (!this.mulai || Math.random() < dt * 3)) { const i = this.dekat[Math.floor(Math.random() * this.dekat.length)], e = tetangga[i][0], d = Math.hypot(sx[i] - x, sz[i] - z); if (e && d > (this.mulai ? 45 : 10)) { Object.assign(w, { a: i, b: e.k, l: e.l, hw: e.j.w / 2, s: 0, geser: 0, ada: true, sapa: 0 }); p.set(0, 0, 0); o.tampil = true; } } if (!w.ada) continue; }
      const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), datang = d < 4 + laju * 0.9 && laju > 3 && dx * vx + dz * vz > -1; w.geser += ((datang ? 1.3 : 0) - w.geser) * (1 - Math.exp(-5 * dt)); if (this.sapa > t && d < 25) w.sapa = t + 1.8; const diam = datang || w.sapa > t; if (!diam) w.s += w.v * dt;
      if (w.s >= w.l) { w.s -= w.l; const q = tetangga[w.b], pl = q.filter((e) => e.k !== w.a), e = pl.length ? pl[Math.floor(Math.random() * pl.length)] : q[0]; w.a = w.b; w.b = e.k; w.l = e.l; w.hw = e.j.w / 2; }
      const ax = sx[w.a], az = sz[w.a], ux = (sx[w.b] - ax) / w.l, uz = (sz[w.b] - az) / w.l, f = (w.hw + 0.75 + w.geser) * w.sisi, tx = ax + ux * w.s + uz * f, tz = az + uz * w.s - ux * f, k = p.lengthSq() && Math.hypot(tx - p.x, tz - p.z) < 8 ? 1 - Math.exp(-3 * dt) : 1, x0 = p.x, z0 = p.z; p.x += (tx - p.x) * k; p.z += (tz - p.z) * k; const e = Math.hypot(p.x - x, p.z - z), jr = laju > 6 ? 1.6 : 0.6; if (e < jr && e > 0.01) { p.x = x + (p.x - x) / e * jr; p.z = z + (p.z - z) / e * jr; } p.y = this.D.tinggi(p.x, p.z);
      const v = k === 1 ? w.v : Math.hypot(p.x - x0, p.z - z0) / dt, hadap = diam ? Math.atan2(x - p.x, z - p.z) : v > 0.3 && k < 1 ? Math.atan2(p.x - x0, p.z - z0) : Math.atan2(ux, uz); o.h += Math.atan2(Math.sin(hadap - o.h), Math.cos(hadap - o.h)) * (1 - Math.exp(-6 * dt)); o.x = p.x; o.y = p.y; o.z = p.z; o.laju = diam ? 0 : Math.min(v, 2.6); o.main(w.sapa > t ? 'lambai' : diam ? 'diam' : 'langkah');
    } this.mulai = true;
  }
}
