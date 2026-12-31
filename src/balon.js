import * as THREE from 'three';
import { mesh } from './model.js';
import { pilihan } from './materi.js';

const WARNA = ['#ff5d4a', '#2f7df6', '#ffb21f', '#22b07d', '#a855f7', '#ff6fae'];
const JUMLAH = 4;

/** Game tangkap balon. Memakai panggung (renderer, kamera, mobil, konfeti) milik Balapan. */
export class Balon {
  constructor(panggung, teksturLabel) {
    this.p = panggung; this.tekstur = teksturLabel; this.v = new THREE.Vector3();
    const bola = new THREE.SphereGeometry(1, 28, 20), simpul = new THREE.ConeGeometry(0.16, 0.22, 10), tali = new THREE.CylinderGeometry(0.018, 0.018, 1.7, 5);
    this.balon = Array.from({ length: JUMLAH }, () => {
      const g = new THREE.Group(), m = new THREE.MeshPhongMaterial({ shininess: 90, specular: '#777777' });
      mesh(bola, m, 0, 0, 0, g).scale.y = 1.14; mesh(simpul, m, 0, -1.2, 0, g); mesh(tali, '#fffaf0', 0, -2.1, 0, g);
      const label = new THREE.Sprite(new THREE.SpriteMaterial({ fog: false })); label.scale.setScalar(1.55); g.add(label);
      g.visible = false; panggung.scene.add(g); return { g, m, label, keadaan: 'kosong' };
    });
  }

  sembunyi() { this.balon.forEach((b) => { b.g.visible = false; b.keadaan = 'kosong'; }); }

  /** acara: { soal(item), ulang(item), jawab(benar, item, dipilih), selesai({salah}) } */
  mulai(soal, level, acara) {
    Object.assign(this, { antre: [...soal], total: soal.length, level, acara, ke: 0, benar: 0, salah: 0, tunda: 0.5, item: null, jalan: false, usai: false, lompat: 0 });
  }

  tata() {
    const tegak = this.p.tegak;
    return { kolom: tegak ? 2 : 4, jarakX: tegak ? 4.7 : 4.7, r: tegak ? 1.8 : 1.45, dasar: tegak ? 5.7 : 4.6, baris: 5.6, atas: tegak ? 19 : 12, bawah: tegak ? -3 : -2 };
  }

  soalBaru() {
    const item = this.antre.shift();
    if (!item) { this.usai = true; this.item = null; this.p.ledak(0, 5, 0); this.acara.selesai({ salah: this.salah }); return; }
    const opsi = pilihan(item, this.level, this.ke >= this.total / 2, JUMLAH), mulaiWarna = Math.floor(Math.random() * WARNA.length), t = this.tata();
    this.balon.forEach((b, i) => {
      if (!opsi[i]) { b.keadaan = 'kosong'; b.g.visible = false; return; }
      const baris = Math.floor(i / t.kolom);
      Object.assign(b, { item: opsi[i], keadaan: 'naik', i, fase: Math.random() * 6, y: t.bawah - 1.5 - Math.random() * 1.6 - (baris ? 0 : t.baris), tuju: t.dasar + (baris ? 0 : t.baris) * (t.kolom === 2) + (Math.random() - 0.5) * 1.3, goyang: 0, umur: 0 });
      if (t.kolom === 4) b.y = t.bawah - 1.5 - Math.random() * 1.6;
      b.m.color.set(WARNA[(mulaiWarna + i) % WARNA.length]); b.label.material.map = this.tekstur(opsi[i], true); b.label.material.needsUpdate = true; b.g.visible = true;
    });
    this.item = item; this.keliru = 0; this.sepi = 0; this.ke++; this.acara.soal(item);
  }

  /** Ketukan di layar (piksel). Sasaran dibuat sedikit lebih besar dari balonnya untuk jari anak. */
  ketuk(sx, sy) {
    if (!this.item || !this.jalan) return;
    let kena = null, dekat = Infinity;
    for (const b of this.balon) {
      if (b.keadaan !== 'naik') continue;
      const [x, y, r] = this.diLayar(b), d = Math.hypot(sx - x, sy - y) / r;
      if (d < 1.3 && d < dekat) { dekat = d; kena = b; }
    }
    if (!kena) return;
    if (kena.item.id === this.item.id) {
      const item = this.item; this.item = null; this.benar++; this.tunda = 1.7; this.lompat = 0.6;
      kena.keadaan = 'letus'; kena.umur = 0; this.p.ledak(kena.g.position.x, kena.y, 0);
      this.balon.forEach((b) => { if (b.keadaan === 'naik') b.keadaan = 'pergi'; });
      this.acara.jawab(true, item, item);
    } else {
      if (!this.keliru) this.salah++;
      this.keliru++; this.sepi = -1; kena.keadaan = 'pergi'; kena.goyang = 0.7;
      this.acara.jawab(false, this.item, kena.item);
    }
  }
  sasaran() { const b = this.item && this.balon.find((x) => x.keadaan === 'naik' && x.item.id === this.item.id); if (!b) return null; const [x, y, r] = this.diLayar(b); return y + r < innerHeight && y > 100 ? [x, y + r * 0.35] : null; }
  diLayar(b) {
    const kam = this.p.kam, L = this.v, r = b.g.scale.x;
    L.copy(b.g.position).project(kam); const x = (L.x + 1) / 2 * innerWidth, y = (1 - L.y) / 2 * innerHeight;
    L.copy(b.g.position); L.y += r; L.project(kam);
    return [x, y, Math.abs((1 - L.y) / 2 * innerHeight - y)];
  }

  langkah(dt) {
    this.lompat = Math.max(0, this.lompat - dt);
    if (this.jalan && !this.usai) {
      if (!this.item) { this.tunda -= dt; if (this.tunda <= 0 && (!this.p.tahan || this.tunda < -3)) this.soalBaru(); }
      else { this.sepi += dt; if (this.sepi > 6) { this.sepi = 0; this.acara.ulang(this.item); } }
    }
    const t = this.tata(), waktu = this.p.t;
    for (const b of this.balon) {
      if (b.keadaan === 'kosong') continue;
      let s = t.r;
      if (b.keadaan === 'letus') {
        b.umur += dt; s *= 1 + b.umur * 5;
        if (b.umur > 0.09) { b.keadaan = 'kosong'; b.g.visible = false; continue; }
      } else if (b.keadaan === 'pergi') {
        b.goyang -= dt; if (b.goyang <= 0) b.y += dt * 17;
        if (b.y > t.atas + 4) { b.keadaan = 'kosong'; b.g.visible = false; continue; }
      } else {
        b.y += dt * (b.y < b.tuju ? 1.2 + (b.tuju - b.y) * 1.7 : 0.55);
        if (b.y > t.atas) { b.y = t.bawah - 2; b.tuju = t.dasar; } // belum dijawab: muncul lagi dari bawah
        if (this.keliru >= 2 && b.item.id === this.item?.id) s *= 1.08 + Math.sin(waktu * 7) * 0.12;
      }
      const kol = b.i % t.kolom, x = (kol - (t.kolom - 1) / 2) * t.jarakX + Math.sin(waktu * 0.9 + b.fase) * 0.3 + (b.goyang > 0 ? Math.sin(b.goyang * 45) * 0.28 : 0);
      b.g.position.set(x, b.y, -1.5); b.g.scale.setScalar(s); b.g.rotation.z = Math.sin(waktu * 1.3 + b.fase) * 0.06;
      this.v.copy(this.p.kam.position).sub(b.g.position).normalize().multiplyScalar(1.12); b.label.position.copy(this.v);
    }
  }
}
