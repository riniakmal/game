import * as THREE from 'three';
import { bunyikan } from './suara.js';
// Pemain berjalan kaki: gerak mengikuti arah kamera, menabrak bangunan dan kendaraan, bisa menendang bola.
const jepit = THREE.MathUtils.clamp, sudut = (a) => Math.atan2(Math.sin(a), Math.cos(a)), lerp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const PAKAIAN = { hasan: { tokoh: 'hasan', baju: '#2f7fd1', tinggi: 0.88 }, hana: { tokoh: 'hana', baju: '#1fa08c', kerudung: '#f6e7d2', tinggi: 0.88 } };
export class Kaki {
  constructor(B) { this.B = B; Object.assign(this, { x: 0, z: 0, y: 0, h: 0, v: 0, kamYaw: 0, tarikan: 0, diam: 0 }); this.pakai('hasan'); }
  pakai(siapa) { if (this.siapa === siapa) return; this.siapa = siapa; const { O } = this.B, lama = this.o; O.lepas(lama); const o = (this.o = O.baru({ ...PAKAIAN[siapa], batas: 400 })); o.penting = true; if (lama) { o.sikap = lama.sikap; o.di = lama.di; o.helm = lama.helm; } }
  get yaw() { return this.kamYaw; } get vf() { return this.v; } get maju() { return [Math.sin(this.h), Math.cos(this.h)]; }
  taruh(x, z, h) { Object.assign(this, { x, z, h, v: 0, y: this.B.dunia.tinggi(x, z), kamYaw: h + Math.PI }); }
  /** Dorong keluar dari benda padat; kembalikan true bila tersentuh. */
  bebaskan(R = 0.28) {
    const D = this.B.dunia, dk = D.dekat(this.x, this.z, 3); let kena = false; const kotak = [...dk.kotak]; for (const m of this.B.badanMobil()) kotak.push(m);
    for (let i = 0; i < 2; i++) { for (const b of kotak) { if (this.y > b.h - 0.2 || (b.y0 != null && this.y + 1.2 < b.y0)) continue; const ex = this.x - b.x, ez = this.z - b.z, u = ex * b.c + ez * b.s, v = -ex * b.s + ez * b.c, qu = jepit(u, -b.w, b.w), qv = jepit(v, -b.d, b.d); let nu = u - qu, nv = v - qv, l = Math.hypot(nu, nv), d; if (l >= R) continue; if (l < 1e-4) { const e = [[b.w - u, 1, 0], [b.w + u, -1, 0], [b.d - v, 0, 1], [b.d + v, 0, -1]].sort((p, q) => p[0] - q[0])[0]; [d, nu, nv] = e; d += R; } else { nu /= l; nv /= l; d = R - l; } this.x += (nu * b.c - nv * b.s) * d; this.z += (nu * b.s + nv * b.c) * d; kena = true; }
      for (const b of dk.bulat) { const dx = this.x - b.x, dz = this.z - b.z, l = Math.hypot(dx, dz) || 1e-4; if (l < R + b.r) { this.x += dx / l * (R + b.r - l); this.z += dz / l * (R + b.r - l); kena = true; } } }
    const W = D.batas; this.x = jepit(this.x, W.x0, W.x1); this.z = jepit(this.z, W.z0, W.z1); return kena;
  }
  lega(x, z) { const s = [this.x, this.z, this.y]; this.x = x; this.z = z; this.y = this.B.dunia.tinggi(x, z); const k = this.bebaskan(0.26); [this.x, this.z, this.y] = s; return !k; }
  langkah(dt) {
    const { B, o } = this, k = B.kendali, jx = jepit((k.jx || 0) + k.kanan - k.kiri, -1, 1), jy = jepit((k.jy || 0) + k.gas - k.rem, -1, 1), kuat = Math.min(1, Math.hypot(jx, jy)), tuju = kuat < 0.12 ? 0 : k.lari ? 5 : kuat < 0.55 ? 1.5 : 2.7;
    if (tuju) { const a = this.kamYaw - Math.atan2(jx, jy), h = a + Math.PI, b = sudut(h - this.h), p = b * (1 - Math.exp(-10 * dt)); this.h = sudut(this.h + p); o.miring = lerp(o.miring ?? 0, jepit(-p / dt * this.v * 0.012, -0.14, 0.14), 7, dt); if (Math.abs(b) > 1.9) this.v *= Math.exp(-6 * dt); } else o.miring = lerp(o.miring ?? 0, 0, 8, dt);
    this.v += jepit(tuju - this.v, -13 * dt, 7 * dt); if (this.v < 0.05 && !tuju) this.v = 0; const x0 = this.x, z0 = this.z, y0 = this.y, s = Math.sin(this.h), c = Math.cos(this.h); this.x += s * this.v * dt; this.z += c * this.v * dt; this.bebaskan();
    let y = B.dunia.tinggi(this.x, this.z); if (y - y0 > 0.5) { this.x = x0; this.z = z0; y = y0; this.v = 0; } const nyata = Math.hypot(this.x - x0, this.z - z0) / dt; if (nyata < this.v * 0.5) this.v = Math.max(nyata, this.v * Math.exp(-10 * dt)); this.y = lerp(y0, y, 18, dt);
    for (const b of B.T.mudah) { const p = b.o.position, dx = p.x - this.x, dz = p.z - this.z, l = Math.hypot(dx, dz) || 1e-4; if (l > b.r + 0.3 || p.y > this.y + 1.4 || this.v < 0.4) continue; const q = this.v * (b.pantul ? 2.1 : 0.9); b.diam = false; b.v.set(dx / l * q, b.pantul ? 2.4 + this.v * 0.4 : 0.8, dz / l * q); b.p.set((Math.random() - 0.5) * q, 0, (Math.random() - 0.5) * q); if ((this.tTendang ?? -9) < B.t - 0.4) { this.tTendang = B.t; bunyikan.krucil(); } }
    // Kamera pelan-pelan kembali ke belakang pemain saat berjalan
    if (tuju && B.sentuhKam < 0 && jy > -0.5) this.kamYaw += sudut(this.h + Math.PI - this.kamYaw) * (1 - Math.exp(-(k.lari ? 1.5 : 1.1) * dt)); this.kamYaw = sudut(this.kamYaw);
    if (this.sapa > 0) { this.sapa -= dt; o.main('lambai', 0.2); this.diam = 0; } else if (this.v > 0.12) { o.main('langkah', 0.18); this.diam = 0; } else { this.diam += dt; o.main(this.diam > 9 && this.diam % 22 < 7 ? 'lihat' : 'diam', 0.3); }
    Object.assign(o, { x: this.x, y: this.y, z: this.z, h: this.h, laju: this.v }); const f = Math.floor(o.irama * 2); if (this.v > 0.6 && f !== this.injak) bunyikan.langkah?.(this.v / 5); this.injak = f;
  }
}
