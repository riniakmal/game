import * as THREE from 'three';
// Peta Ciburial: gambar dasar sekali jadi, peta kecil yang ikut berputar, dan panah petunjuk di atas jalan.
const WARNA = ['#b9d68a', '#7fb06c', '#d3d98d', '#e4dcc2', '#cbe0a0', '#8cc3e0'], SK = 0.45;
export class Peta {
  constructor(D, T) {
    this.D = D; this.T = T; const { P } = D, B = P.B, w = this.w = Math.round((B.x1 - B.x0) * SK), h = this.h = Math.round((B.z1 - B.z0) * SK), c = this.dasar = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    // Warna lahan dengan bayangan lereng
    const m = 4, kc = document.createElement('canvas'); kc.width = Math.ceil(w / m); kc.height = Math.ceil(h / m); const kx = kc.getContext('2d'), d = kx.createImageData(kc.width, kc.height), W = WARNA.map((s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16))), l = m / SK;
    for (let j = 0, o = 0; j < kc.height; j++) for (let i = 0; i < kc.width; i++, o += 4) { const X = B.x0 + (i + 0.5) * l, Z = B.z0 + (j + 0.5) * l, q = W[D.jenisLahan(X, Z)] ?? W[0], t = Math.max(0.78, Math.min(1.12, 1 + (D.tanah(X + l, Z + l) - D.tanah(X - l, Z - l)) / l * 0.32)); for (let k = 0; k < 3; k++) d.data[o + k] = q[k] * t; d.data[o + 3] = 255; }
    kx.putImageData(d, 0, 0); x.drawImage(kc, 0, 0, kc.width * m, kc.height * m);
    x.fillStyle = '#c98a6b'; for (const r of P.rumah) { x.setTransform(r.c, r.s, -r.s, r.c, this.px(r.x), this.pz(r.z)); x.fillRect(-r.w / 2 * SK, -r.d / 2 * SK, r.w * SK, r.d * SK); } x.setTransform(1, 0, 0, 1, 0, 0);
    x.lineCap = x.lineJoin = 'round'; for (const lapis of [0, 1]) for (const j of P.jalan) { x.beginPath(); j.p.forEach((i, k) => x[k ? 'lineTo' : 'moveTo'](this.px(P.sx[i]), this.pz(P.sz[i]))); x.strokeStyle = lapis ? (j.w >= 5.7 ? '#ffe9a8' : '#ffffff') : '#8c8573'; x.lineWidth = Math.max(j.w * SK * 1.25, j.w >= 5.7 ? 4 : 2.4) + (lapis ? 0 : 1.6); x.stroke(); }
  }
  px(x) { return (x - this.D.P.B.x0) * SK; } pz(z) { return (z - this.D.P.B.z0) * SK; }
  /** Letak pada peta penuh dalam persen. */
  persen(x, z) { return [this.px(x) / this.w * 100, this.pz(z) / this.h * 100]; }
  garis(x, r, lebar) { if (!r || r.length < 2) return; for (const [w, l] of [['#ffffff', lebar * 1.7], ['#1e6fd9', lebar]]) { x.beginPath(); r.forEach((p, k) => x[k ? 'lineTo' : 'moveTo'](this.px(p[0]), this.pz(p[2]))); x.strokeStyle = w; x.lineWidth = l; x.lineCap = x.lineJoin = 'round'; x.stroke(); } }
  /** Peta kecil bulat; arah mobil selalu ke atas. */
  kecil(kv, B) {
    const n = kv.width, x = kv.getContext('2d'), s = n / 150; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#1b2620'; x.fillRect(0, 0, n, n); x.translate(n / 2, n * 0.6); x.rotate(B.ku.yaw); x.scale(s, s); const X = this.px(B.ku.x), Z = this.pz(B.ku.z); x.translate(-X, -Z); const a = Math.max(0, X - 110), b = Math.max(0, Z - 110), c = Math.min(this.w, X + 110), d = Math.min(this.h, Z + 110); if (c > a && d > b) x.drawImage(this.dasar, a, b, c - a, d - b, a, b, c - a, d - b); const T = B.tujuan; if (T) this.garis(x, B.sisaRute, 4);
    const titik = (px, pz, isi, w, r = 9) => { const e = Math.hypot(px - X, pz - Z), k = Math.min(1, 60 / (e || 1)); if (k < 1 && !w.tepi) return; x.save(); x.translate(X + (px - X) * k, Z + (pz - Z) * k); x.rotate(-B.ku.yaw); x.beginPath(); x.arc(0, 0, r, 0, 7); x.fillStyle = w.w; x.fill(); x.font = `${r * 1.25}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(isi, 0, 0.6); x.restore(); };
    for (const t of this.T.daftar) titik(this.px(t.lx), this.pz(t.lz), t.ikon, { w: '#ffffff' }); if (T) titik(this.px(T.x), this.pz(T.z), T.ikon ?? '★', { w: '#ffd23f', tepi: true }, 11);
    x.setTransform(1, 0, 0, 1, n / 2, n * 0.6); x.scale(s, s); x.beginPath(); x.moveTo(0, -10); x.lineTo(7.5, 8); x.lineTo(0, 4.5); x.lineTo(-7.5, 8); x.closePath(); x.fillStyle = '#e8432f'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke();
  }
  /** Peta penuh beserta jalurnya. */
  penuh(kv, B, rute) { const x = kv.getContext('2d'); kv.width = this.w; kv.height = this.h; x.drawImage(this.dasar, 0, 0); this.garis(x, rute, 12); const X = this.px(B.ku.x), Z = this.pz(B.ku.z); x.translate(X, Z); x.rotate(-B.ku.yaw); x.scale(3.4, 3.4); x.beginPath(); x.moveTo(0, -11); x.lineTo(8, 8); x.lineTo(0, 4.5); x.lineTo(-8, 8); x.closePath(); x.fillStyle = '#e8432f'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); }
}

/** Jalur sebagai titik-titik [x, y, z] dari tempat pemain ke tujuan. */
export function jalur(D, x, z, tujuan) {
  const { sx, sy, sz } = D.P, l = D.P.lots.find((q) => Math.abs((x - q.x) * q.c + (z - q.z) * q.s) < q.w / 2 && Math.abs(-(x - q.x) * q.s + (z - q.z) * q.c) < q.d / 2 + 1), awal = []; if (l) { const batas = l.w < 30 ? 3.5 : 4, u = Math.max(-batas, Math.min(batas, (x - l.x) * l.c + (z - l.z) * l.s)), v = l.d / 2 + 2; [x, z] = [l.x + u * l.c - v * l.s, l.z + u * l.s + v * l.c]; awal.push([x, D.tinggi(x, z), z]); } // dari dalam halaman: lewat gerbangnya dulu
  const r = D.rute(D.simpulDekat(x, z), tujuan.i).map((k) => [sx[k], sy[k], sz[k]]); if (r.length > 1 && (r[0][0] - x) * (r[1][0] - r[0][0]) + (r[0][2] - z) * (r[1][2] - r[0][2]) < 0) r.shift(); // jangan mulai dengan mundur
  r.unshift(...awal); if (Math.hypot(tujuan.x - sx[tujuan.i], tujuan.z - sz[tujuan.i]) > 3) r.push([tujuan.x, D.tinggi(tujuan.x, tujuan.z), tujuan.z]); return r;
}
const panjang = (r) => { let s = 0; for (let i = 1; i < r.length; i++) s += Math.hypot(r[i][0] - r[i - 1][0], r[i][2] - r[i - 1][2]); return s; };
export const jarakRute = panjang;

/** Belokan berikutnya pada sisa rute: { m, arah (derajat panah), kata }. */
export function belokan(B) {
  const r = B.sisaRute; if (!r || r.length < 2 || B.jarak < 25) return null; const T = []; for (let i = 1, s = 0; i < r.length && s < 420; i++) { const dx = r[i][0] - r[i - 1][0], dz = r[i][2] - r[i - 1][2], l = Math.hypot(dx, dz); if (l < 0.3) continue; T.push([s, s + l, Math.atan2(dx, -dz)]); s += l; } if (!T.length) return null; const di = (s) => (T.find((t) => s <= t[1]) ?? T[T.length - 1])[2], akhir = T[T.length - 1][1], beda = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const a0 = beda(T[0][2], -B.ku.yaw); if (Math.abs(a0) > 2.2) return { m: 0, arah: 180, kata: 'Putar balik' };
  for (let s = 0; s < akhir - 12; s += 4) { const b = beda(di(s + 15), di(Math.max(0, s - 5))); if (Math.abs(b) > 0.75) { let m = s; for (const t of T) if (t[0] >= s - 5 && t[0] <= s + 15 && Math.abs(beda(t[2], di(Math.max(0, s - 5)))) > 0.35) { m = t[0]; break; } return { m, arah: b > 0 ? 90 : -90, kata: b > 0 ? 'Belok kanan' : 'Belok kiri' }; } }
  return { m: Math.min(akhir, B.jarak), arah: 0, kata: 'Lurus terus' };
}

/** Panah biru di permukaan jalan menuju B.tujuan. */
export class Petunjuk {
  constructor(B, n = 14) {
    this.B = B; const s = new THREE.Shape(); s.moveTo(0, 0.95); s.lineTo(1.05, -0.25); s.lineTo(1.05, -0.95); s.lineTo(0, 0.2); s.lineTo(-1.05, -0.95); s.lineTo(-1.05, -0.25); const g = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
    this.o = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#1e90ff', transparent: true, opacity: 0.88, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide }), n); this.o.frustumCulled = false; this.o.count = 0; this.n = n; B.scene.add(this.o);
    const t = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true); this.tiang = new THREE.Mesh(t, new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false })); this.tiang.visible = false; B.scene.add(this.tiang); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.v = new THREE.Vector3(); this.u = new THREE.Vector3(1, 1, 1.7);
  }
  setel(t) { const { B } = this; B.tujuan = t; B.sisaRute = null; B.jarak = 0; this.o.count = 0; this.tiang.visible = !!t; if (!t) return; this.hitung(); this.tiang.position.set(t.x, B.dunia.tinggi(t.x, t.z) + 6, t.z); this.tiang.scale.set(t.r ?? 3, 12, t.r ?? 3); }
  hitung() { const { B } = this; this.r = jalur(B.dunia, B.ku.x, B.ku.z, B.tujuan); this.k = 0; this.tunda = 1.2; }
  langkah(dt) {
    const { B } = this, t = B.tujuan; if (!t) return; const r = this.r; this.tunda -= dt; let baik = [1e9, 0, 0]; for (let i = Math.max(0, this.k - 2); i < Math.min(r.length - 1, this.k + 14); i++) { const [ax, , az] = r[i], dx = r[i + 1][0] - ax, dz = r[i + 1][2] - az, l = dx * dx + dz * dz || 1, f = Math.max(0, Math.min(1, ((B.ku.x - ax) * dx + (B.ku.z - az) * dz) / l)), d = Math.hypot(ax + dx * f - B.ku.x, az + dz * f - B.ku.z); if (d < baik[0]) baik = [d, i, f]; }
    const lurus = Math.hypot(t.x - B.ku.x, t.z - B.ku.z); if (r.length < 2 || baik[0] === 1e9) { B.sisaRute = [[B.ku.x, B.ku.y, B.ku.z], [t.x, 0, t.z]]; B.jarak = lurus; this.o.count = 0; return; } if (baik[0] > 24 && this.tunda < 0) { this.hitung(); return; }
    this.k = baik[1]; const a = r[this.k], b = r[this.k + 1], p0 = a.map((v, i) => v + (b[i] - v) * baik[2]), sisa = B.sisaRute = [p0, ...r.slice(this.k + 1)]; B.jarak = Math.max(lurus, panjang(sisa)); let n = 0, s = 7 - (B.t * 5) % 6, i = 1, jalan = 0; while (n < this.n && i < sisa.length) { const p = sisa[i - 1], q = sisa[i], l = Math.hypot(q[0] - p[0], q[2] - p[2]); if (jalan + l < s || l < 0.01) { jalan += l; i++; continue; } const f = (s - jalan) / l, x = p[0] + (q[0] - p[0]) * f, z = p[2] + (q[2] - p[2]) * f; this.e.set(Math.atan2(q[1] - p[1], l), Math.atan2(-(q[0] - p[0]), -(q[2] - p[2])), 0); this.o.setMatrixAt(n++, this.m.compose(this.v.set(x, B.dunia.tinggi(x, z) + 0.1, z), this.q.setFromEuler(this.e), this.u)); s += 6; } this.o.count = n; this.o.instanceMatrix.needsUpdate = true; this.tiang.material.opacity = 0.26 + Math.sin(B.t * 4) * 0.1;
  }
}
