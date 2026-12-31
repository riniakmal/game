import * as THREE from 'three';
import { buatKart, mesh } from './model.js';
import { buatDunia } from './dunia.js';
import { pilihan } from './materi.js';
import { Balon } from './balon.js';
import { Kereta } from './kereta.js';

const LAJUR = 4.2, JARAK_SOAL = 108;
const BINGKAI = ['#3b82f6', '#f59e0b', '#a855f7'];
const lerp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

const tekstur = new Map();
function teksturLabel(item, bulat = false) {
  const kunci = (bulat ? 'b' : '') + (item.arab ? 'a' : 'l') + item.label, muat = bulat ? 158 : 205;
  if (tekstur.has(kunci)) return tekstur.get(kunci);
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#fffdf5'; if (bulat) { x.arc(128, 128, 126, 0, 7); x.fill(); } else x.fillRect(0, 0, 256, 256);
  const pas = (px) => { x.font = item.arab ? `700 ${px}px "Scheherazade New"` : `800 ${px}px "Baloo 2"`; return x.measureText(item.label); };
  x.fillStyle = '#17233f'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  let m = pas(200);
  const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  m = pas(200 * Math.min(muat / w, muat / h, 1.25));
  x.fillText(item.label, 128 - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, 128 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  tekstur.set(kunci, t); return t;
}

export class Balapan {
  constructor(kanvas) {
    this.r = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: 'high-performance' });
    this.r.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    this.scene = new THREE.Scene();
    this.kam = new THREE.PerspectiveCamera(60, 1, 0.1, 260);
    this.dunia = buatDunia(this.scene);
    this.mode = 'menu'; this.jarak = 0; this.laju = 0; this.x = 0; this.lajur = 0; this.t = 0;
    this.gerbang = null; this.putaran = 0;
    this.lihat = new THREE.Vector3(0, 1, 0);

    this.lawan = [['kucing', '#22b8a6', -1, 0.0], ['robot', '#ff8a3d', 1, 2.1]].map(([j, w, sisi, fase]) => {
      const k = buatKart(j, w); k.position.x = sisi * 8.5; k.visible = false; this.scene.add(k);
      return { k, fase, rel: 0 };
    });

    const papan = new THREE.PlaneGeometry(3.3, 3.3), kayu = new THREE.BoxGeometry(3.9, 3.9, 0.25), tiang = new THREE.CylinderGeometry(0.13, 0.13, 1.4, 8);
    this.papan = [-1, 0, 1].map((l) => {
      const g = new THREE.Group(); g.position.x = l * LAJUR; g.visible = false;
      const isi = new THREE.Group(); isi.position.y = 2.95; g.add(isi);
      mesh(kayu, new THREE.MeshLambertMaterial({ color: BINGKAI[l + 1], transparent: true }), 0, 0, 0, isi);
      const muka = mesh(papan, new THREE.MeshBasicMaterial({ transparent: true, fog: false }), 0, 0, 0.14, isi);
      for (const s of [-1, 1]) mesh(tiang, '#fffaf0', s * 1.4, 0.6, 0, g);
      this.scene.add(g); return { g, isi, muka, kayu: isi.children[0] };
    });

    const garis = this.garis = new THREE.Group(); garis.visible = false; this.scene.add(garis);
    for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.4, 0.4, 9, 12), '#ff5d4a', s * 11.4, 4.5, 0, garis);
    for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) mesh(new THREE.BoxGeometry(1.15, 1.15, 0.3), (i + j) % 2 ? '#17233f' : '#ffffff', -10.9 + i * 1.147, 7.4 + j * 1.15, 0, garis);

    this.konfeti = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.24, 0.05), new THREE.MeshBasicMaterial(), 90);
    this.konfeti.frustumCulled = false; this.konfeti.visible = false; this.scene.add(this.konfeti);
    const w = ['#ffc93c', '#ff5d4a', '#17a697', '#a855f7', '#ffffff'].map((c) => new THREE.Color(c));
    this.butir = Array.from({ length: 90 }, (_, i) => { this.konfeti.setColorAt(i, w[i % 5]); return { p: new THREE.Vector3(), v: new THREE.Vector3() }; });
    this.umur = 0;
    this.balon = new Balon(this, teksturLabel); this.kereta = new Kereta(this, teksturLabel);

    addEventListener('resize', () => this.ukur()); this.ukur();
    let lalu = performance.now(), lambat = 0;
    this.r.setAnimationLoop((now) => {
      const mentah = (now - lalu) / 1000; lalu = now;
      // Perangkat pelan: turunkan resolusi supaya tetap lancar.
      if ((this.mode === 'main' || this.mini || this.luar) && mentah < 0.3) { lambat = Math.max(0, lambat + (mentah > 0.027 ? 1 : -1)); if (lambat > 90 && this.r.getPixelRatio() > 1) { this.r.setPixelRatio(1); lambat = 0; } else if (lambat > 90 && this.luar?.hemat) { this.luar.hemat(); lambat = 0; } }
      if (this.luar) { this.luar.langkah(Math.min(mentah, 0.05)); this.r.render(this.luar.scene, this.luar.kam); return; } // mode mobil memakai panggung sendiri
      if (!this.jeda) this.langkah(Math.min(mentah, 0.05));
      this.r.render(this.scene, this.kam);
    });
  }

  ukur() {
    this.r.setSize(innerWidth, innerHeight, false);
    this.kam.aspect = innerWidth / innerHeight; this.kam.updateProjectionMatrix();
  }
  get tegak() { return innerWidth < innerHeight; }

  pakaiKart(jenis, warna) {
    if (this.kart && this.jenis === jenis) { this.kart.userData.cat.color.set(warna); return; }
    if (this.kart) {
      this.scene.remove(this.kart);
      this.kart.traverse((o) => o.isMesh && o.geometry.dispose());
    }
    this.jenis = jenis; this.kart = buatKart(jenis, warna); this.scene.add(this.kart);
  }

  keMenu() {
    this.mode = 'menu'; this.jeda = false; this.laju = 0; this.x = this.lajur = 0; this.turbo = 0; this.gerbang = null;
    this.garis.visible = false; this.konfeti.visible = false; this.balon.sembunyi(); this.kereta.sembunyi();
    this.papan.forEach((p) => (p.g.visible = false)); this.lawan.forEach((l) => (l.k.visible = false));
  }

  /** acara: { soal(item), jawab(benar, item), selesai({salah, posisi}) } */
  mulai(soal, level, acara) {
    this.keMenu();
    Object.assign(this, { mode: 'siap', antre: [...soal], total: soal.length, level, acara, benar: 0, salah: 0, ulangan: 0, ke: 0, turbo: 0, pelan: 0, tundaSoal: 1.2, putaran: 0 });
    this.lawan.forEach((l, i) => { l.k.visible = true; l.rel = 1 + i * 2.5; });
  }
  /** Game selain balapan: 'balon' atau 'kereta'. */
  get mini() { return this.mode === 'balon' ? this.balon : this.mode === 'kereta' ? this.kereta : null; }
  mulaiMini(jenis, soal, level, acara) { this.keMenu(); this.mode = jenis; this.mini.mulai(soal, level, acara); }
  jalan() { if (this.mode === 'siap') this.mode = 'main'; else if (this.mini) this.mini.jalan = true; }
  ketuk(x, y) { if (this.mini && !this.jeda) this.mini.ketuk(x, y); }
  pindah(l) { if (this.mini) return; this.lajur = Math.max(-1, Math.min(1, l)); }
  /** Titik layar yang perlu disentuh untuk menjawab benar (untuk petunjuk tangan); null bila tidak perlu. */
  sasaran() {
    if (this.jeda) return null; if (this.mini) return this.mini.sasaran();
    const g = this.gerbang; if (this.mode !== 'main' || !g || g.dijawab) return null;
    const i = this.papan.findIndex((p) => p.item.id === g.item.id); return i - 1 === this.lajur ? null : [(i + 0.5) / 3 * innerWidth, innerHeight * 0.62];
  }
  geser(d) { this.pindah(this.lajur + d); }
  get posisi() { return 1 + this.lawan.filter((l) => l.rel > 0).length; }

  soalBaru() {
    const item = this.antre.shift();
    if (!item) { this.finis = this.jarak + 75; this.garis.visible = true; this.tundaSoal = Infinity; return; }
    const opsi = pilihan(item, this.level, this.ke >= this.total / 2);
    // Soal belajar pertama: jawaban tidak di lajur mobil, supaya anak mencoba berpindah lajur.
    const l = this.lajur + 1; if (this.pemula && opsi[l] === item) { const m = l === 1 ? (Math.random() < 0.5 ? 0 : 2) : 1; [opsi[l], opsi[m]] = [opsi[m], opsi[l]]; }
    this.papan.forEach((p, i) => {
      p.g.visible = true; p.item = opsi[i]; p.g.scale.setScalar(1); p.g.position.y = 0; p.isi.rotation.set(0, 0, 0); p.isi.position.z = 0;
      p.muka.material.map = teksturLabel(opsi[i]); p.muka.material.needsUpdate = true;
      p.muka.material.opacity = p.kayu.material.opacity = 1;
    });
    this.gerbang = { item, di: this.jarak + JARAK_SOAL, dijawab: false, umur: 0, diulang: false };
    this.ke++; this.acara.soal(item);
  }

  jawab() {
    const g = this.gerbang, l = Math.max(-1, Math.min(1, Math.round(this.x / LAJUR))), dipilih = this.papan[l + 1];
    g.dijawab = true; g.pilih = l; g.betul = dipilih.item.id === g.item.id;
    if (g.betul) { this.benar++; this.turbo = 1.7; this.ledak(l * LAJUR); }
    else {
      this.salah++; this.pelan = 1.5;
      if (this.ulangan < 4) { this.ulangan++; this.antre.push(g.item); } // beri kesempatan mencoba lagi
    }
    this.acara.jawab(g.betul, g.item, dipilih.item);
    this.tundaSoal = g.betul ? 1.5 : 2.4;
  }

  ledak(x, y = 1.5, z = null) {
    this.umur = 1.6; this.konfeti.visible = true;
    for (const b of this.butir) { b.p.set(x + (Math.random() - 0.5) * 2, y + (z === null ? Math.random() * 3 : Math.random() - 0.5), z ?? -3); b.v.set((Math.random() - 0.5) * 13, z === null ? 3 + Math.random() * 9 : -3 + Math.random() * 11, z === null ? -9 + Math.random() * 8 : (Math.random() - 0.5) * 5); }
  }

  langkah(dt) {
    this.t += dt;
    const main = this.mode === 'main';
    if (this.mini) { this.mini.langkah(dt); if (this.mini.usai && this.umur <= 0.4) this.ledak((Math.random() - 0.5) * 6, 6, 0); }
    if (main) {
      this.turbo = Math.max(0, this.turbo - dt); this.pelan = Math.max(0, this.pelan - dt);
      const dasar = this.pemula ? 10 : this.ke <= 1 ? 14 : 18;
      this.laju = lerp(this.laju, this.turbo ? 36 : this.pelan ? 8 : dasar, this.turbo ? 4 : 3, dt);
      this.jarak += this.laju * dt;
      for (const l of this.lawan) { l.rel += (19.6 + Math.sin(this.t * 0.7 + l.fase) * 3 - this.laju) * dt; l.rel = Math.max(-13, Math.min(24, l.rel)); }

      const g = this.gerbang;
      if (g) {
        g.umur += dt;
        if (!g.dijawab && this.jarak >= g.di - 2) this.jawab();
        if (!g.dijawab && !g.diulang && g.umur > 3.6) { g.diulang = true; this.acara.ulang?.(g.item); }
        if (this.jarak > g.di + 14) { this.papan.forEach((p) => (p.g.visible = false)); }
      }
      if (!g || g.dijawab) { this.tundaSoal -= dt; if (this.tundaSoal <= 0 && (!this.tahan || this.tundaSoal < -3)) this.soalBaru(); }
      if (this.finis && this.jarak >= this.finis) {
        this.finis = 0; this.mode = 'menang'; this.gerbang = null; this.turbo = 0;
        const posisi = this.posisi; this.ledak(0); this.acara.selesai({ salah: this.salah, posisi });
      }
    } else if (this.mode === 'menang') {
      this.laju = lerp(this.laju, 0, 1.6, dt); this.jarak += this.laju * dt; this.putaran += dt; this.lajur = 0;
      if (this.umur <= 0.4) this.ledak(0);
      for (const l of this.lawan) l.rel += (this.posisi === 1 ? -9 : 6) * dt * Math.exp(-this.putaran);
    }

    if (this.gerbang) {
      const g = this.gerbang, z = this.jarak - g.di;
      this.papan.forEach((p, i) => {
        p.g.position.z = z;
        if (!g.dijawab) { p.isi.position.y = 2.95 + Math.sin(this.t * 3 + i) * 0.09; return; }
        const betul = p.item.id === g.item.id, kena = i - 1 === g.pilih;
        if (kena && betul) { const s = p.g.scale.x + dt * 3.5; p.g.scale.setScalar(s); p.muka.material.opacity = p.kayu.material.opacity = Math.max(0, 1 - (s - 1) * 1.5); }
        else {
          // Papan lain rebah dan memudar supaya jalan tidak tertutup.
          if (kena) p.isi.rotation.x = Math.max(-1.5, p.isi.rotation.x - dt * 9);
          p.g.position.y -= dt * 9; p.muka.material.opacity = p.kayu.material.opacity = Math.max(0, p.muka.material.opacity - dt * 3.5);
        }
      });
    }
    if (this.finis || this.mode === 'menang') this.garis.position.z = this.finis ? this.jarak - this.finis : this.garis.position.z + this.laju * dt;

    if (this.konfeti.visible) {
      this.umur -= dt; const o = this._o ??= new THREE.Object3D();
      this.butir.forEach((b, i) => { b.v.y -= 15 * dt; b.p.addScaledVector(b.v, dt); o.position.copy(b.p); o.rotation.set(this.t * 6 + i, this.t * 4 + i, 0); o.scale.setScalar(Math.max(0, Math.min(1, this.umur))); o.updateMatrix(); this.konfeti.setMatrixAt(i, o.matrix); });
      this.konfeti.instanceMatrix.needsUpdate = true;
      if (this.umur <= 0) this.konfeti.visible = false;
    }

    this.dunia.perbarui(this.jarak, dt);
    this.gerakkan(dt);
  }

  gerakkan(dt) {
    const k = this.kart; if (!k) return;
    const lama = this.x; this.x = lerp(this.x, this.lajur * LAJUR, 8, dt);
    const vx = (this.x - lama) / Math.max(dt, 0.001), u = k.userData, menu = this.mode === 'menu', balon = this.mode === 'balon', diam = menu || balon; k.visible = this.mode !== 'kereta';
    k.position.x = this.x;
    k.rotation.y = balon ? Math.PI + Math.sin(this.t * 0.8) * 0.22 : menu ? Math.PI + 0.55 + Math.sin(this.t * 0.5) * 0.35 : -vx * 0.018;
    u.badan.rotation.z = vx * 0.009; u.badan.position.y = Math.sin(this.t * (diam ? 3 : 24)) * (diam ? 0.03 : 0.018);
    k.position.y = balon ? Math.sin(Math.min(1, this.balon.lompat / 0.6) * Math.PI) * 0.9 : 0;
    u.badan.rotation.x = lerp(u.badan.rotation.x, this.turbo > 0 ? 0.07 : 0, 6, dt);
    u.kepala.rotation.z = -vx * 0.012 + Math.sin(this.t * 2) * 0.03;
    if (this.mode === 'menang') u.kepala.position.y = 1.18 + Math.abs(Math.sin(this.t * 6)) * 0.12;
    u.roda.forEach((r) => (r.rotation.x -= this.laju * dt / 0.47));
    u.api.forEach((a) => { a.visible = this.turbo > 0.2; a.scale.z = 0.8 + Math.random() * 0.7; });
    for (const l of this.lawan) { l.k.position.z = -l.rel; l.k.userData.badan.position.y = Math.sin(this.t * 22 + l.fase) * 0.02; l.k.userData.roda.forEach((r) => (r.rotation.x -= this.laju * dt / 0.47)); }

    // Kamera
    const c = this.kam, tegak = this.tegak; let px, py, pz, lx, ly, lz, hf;
    if (menu) {
      // Mobil di kiri (mendatar) atau di atas (tegak); menu mengisi sisanya.
      hf = tegak ? 38 : 58;
      [px, py, pz] = [0, 2.6, tegak ? 11 : 10.5]; [lx, ly, lz] = tegak ? [0, -1.5, 0] : [3.1, 1.2, 0];
    } else if (this.mode === 'kereta') {
      hf = tegak ? 50 : 74; const usai = this.kereta.usai;
      [px, py, pz] = tegak ? [0, 7, 15] : [0, 5.6, 13]; [lx, ly, lz] = tegak ? [0, usai ? -2.5 : 0.6, 0] : usai ? [5.2, 1.6, 0] : [0, 1.3, 0];
    } else if (balon) {
      hf = tegak ? 46 : 74; [px, py, pz] = [0, tegak ? 5 : 4.4, 13]; [lx, ly, lz] = tegak ? [0, this.balon.usai ? -1.5 : 7.6, 0] : this.balon.usai ? [4, 3.6, 0] : [0, 5, 0];
    } else if (this.mode === 'menang') {
      const a = Math.min(1, this.putaran / 1.6), s = Math.PI * (a * a * (3 - 2 * a));
      const R = 9; hf = tegak ? 42 : 60; [px, py, pz] = [this.x + Math.sin(s) * R, 5.2 - a * 2.4, Math.cos(s) * R]; [lx, ly, lz] = tegak ? [this.x, 0.2, 0] : [this.x - 2.7 * a, 1, 0];
    } else {
      hf = tegak ? 46 : 74;
      [px, py, pz] = [this.x * 0.7, tegak ? 7 : 5.6, tegak ? 11.5 : 10]; [lx, ly, lz] = [this.x * 0.4, tegak ? 1.6 : 0.1, -13];
    }
    if (this.turbo > 0) hf += 9;
    const q = this.mode === 'menang' ? 9 : 4.5;
    c.position.set(lerp(c.position.x, px, q, dt), lerp(c.position.y, py, q, dt), lerp(c.position.z, pz, q, dt));
    this.lihat.set(lerp(this.lihat.x, lx, q, dt), lerp(this.lihat.y, ly, q, dt), lerp(this.lihat.z, lz, q, dt));
    c.lookAt(this.lihat);
    const vf = Math.min(80, 2 * Math.atan(Math.tan(hf * Math.PI / 360) / c.aspect) * 180 / Math.PI);
    if (Math.abs(vf - c.fov) > 0.02) { c.fov = lerp(c.fov, vf, 5, dt); c.updateProjectionMatrix(); }
  }
}
