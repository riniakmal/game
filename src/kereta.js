import * as THREE from 'three';
import { elips, kotak, mat, mesh, pembalap } from './model.js';
import { acak, pilihanSuku, suku } from './materi.js';

const WARNA = ['#ff8a3d', '#2f9df6', '#a855f7', '#22b07d', '#ff6fae'];
const REL = -1, JARAK = 2.85, LOKO = 3.5; // letak rel (z), jarak antargerbong, jarak loko ke gerbong pertama
const halus = (a) => a * a * (3 - 2 * a);

/** Game kereta kata: ketuk peti suku kata berurutan sampai gerbong membentuk kata. */
export class Kereta {
  constructor(panggung, tekstur) {
    this.p = panggung; this.tekstur = tekstur; this.v = new THREE.Vector3(); this.roda = [];
    const akar = this.akar = new THREE.Group(); akar.visible = false; panggung.scene.add(akar);
    mesh(new THREE.BoxGeometry(110, 0.14, 3.4), '#b9a489', 0, 0.07, REL, akar);
    const bantal = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.12, 2.9), mat('#8a5a35'), 90), o = new THREE.Object3D();
    for (let i = 0; i < 90; i++) { o.position.set(-54 + i * 1.2, 0.19, REL); o.updateMatrix(); bantal.setMatrixAt(i, o.matrix); }
    bantal.frustumCulled = false; akar.add(bantal);
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(110, 0.16, 0.16), '#c9d3df', 0, 0.32, REL + s * 0.85, akar);

    this.rangkaian = new THREE.Group(); this.rangkaian.position.z = REL; akar.add(this.rangkaian);
    this.loko = this.buatLoko(); this.rangkaian.add(this.loko);
    this.gerbong = [0, 1, 2].map((i) => this.buatGerbong(i));
    this.peti = Array.from({ length: 5 }, (_, i) => {
      const g = new THREE.Group(); g.visible = false; akar.add(g);
      kotak(g, WARNA[i], 0, 0, 0, 1.95, 1.95, 1.95, 0.2);
      const muka = mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ fog: false }), 0, 0, 0.985, g);
      return { g, muka, keadaan: 'kosong' };
    });
  }

  rodaDi(p, x, r) {
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(x, 0.4 + r, s * 0.92); p.add(g);
      mesh(new THREE.CylinderGeometry(r, r, 0.2, 20).rotateX(Math.PI / 2), '#22304f', 0, 0, 0, g);
      for (const a of [0, Math.PI / 2]) mesh(new THREE.BoxGeometry(r * 1.7, 0.1, 0.24), '#ffd95c', 0, 0, 0, g).rotation.z = a;
      this.roda.push({ g, r });
    }
  }
  buatLoko() { // moncong menghadap kiri (-x), karena kata dibaca dari kiri setelah loko
    const g = new THREE.Group(), merah = '#e8432f', biru = '#22304f';
    kotak(g, biru, 0, 1, 0, 4, 0.36, 1.9, 0.1);
    mesh(new THREE.CylinderGeometry(0.78, 0.78, 2, 26).rotateZ(Math.PI / 2), merah, -0.95, 1.95, 0, g);
    mesh(new THREE.CylinderGeometry(0.83, 0.83, 0.22, 26).rotateZ(Math.PI / 2), '#ffc93c', -1.95, 1.95, 0, g);
    elips(g, '#fff3b0', -2.08, 2.05, 0, 0.12, 0.34, 0.34);
    mesh(new THREE.CylinderGeometry(0.34, 0.2, 0.85, 16), biru, -1.35, 3.05, 0, g); mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.14, 16), '#ffc93c', -1.35, 3.5, 0, g);
    elips(g, '#ffc93c', -0.5, 2.75, 0, 0.26, 0.3);
    const sapu = mesh(new THREE.ConeGeometry(0.95, 0.9, 4).rotateZ(Math.PI / 2), '#ffc93c', -2.3, 0.75, 0, g); sapu.scale.y = 0.55;
    kotak(g, merah, 1, 1.75, 0, 1.9, 1.15, 1.9, 0.12);
    for (const x of [0.18, 1.82]) for (const z of [-0.82, 0.82]) mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.3, 8), biru, x, 3.35, z, g);
    kotak(g, biru, 1, 4.55, 0, 2.4, 0.2, 2.3, 0.09);
    this.rodaDi(g, -1.35, 0.42); this.rodaDi(g, -0.3, 0.42); this.rodaDi(g, 1.15, 0.6);
    this.asap = [0, 1, 2, 3].map(() => mesh(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 }), 0, 0, 0, g));
    return g;
  }
  buatGerbong(i) {
    const g = new THREE.Group(); this.rangkaian.add(g);
    kotak(g, ['#17a697', '#f0a51a', '#6d5bd0'][i], 0, 1.05, 0, 2.45, 0.42, 2, 0.12);
    mesh(new THREE.BoxGeometry(0.6, 0.12, 0.2), '#22304f', -1.4, 1, 0, g);
    this.rodaDi(g, -0.7, 0.4); this.rodaDi(g, 0.7, 0.4);
    const slot = mesh(new THREE.BoxGeometry(1.9, 1.9, 1.9), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false }), 0, 2.24, 0, g);
    const garis = new THREE.LineSegments(new THREE.EdgesGeometry(slot.geometry), new THREE.LineBasicMaterial({ color: '#22304f' })); slot.add(garis);
    const bayang = mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, fog: false }), 0, 0, 0.97, slot);
    return { g, slot, bayang };
  }

  sembunyi() { this.akar.visible = false; this.peti.forEach((b) => { b.g.visible = false; b.keadaan = 'kosong'; }); }

  /** acara: { soal, ulang, suku(item), jawab(benar, item, dipilih), berangkat(), selesai({salah}) } */
  mulai(soal, level, acara) {
    if (this.jenis !== this.p.jenis) {
      if (this.sopir) this.loko.remove(this.sopir);
      this.jenis = this.p.jenis; this.sopir = pembalap(this.jenis); this.sopir.position.set(1, 1.95, 0.1); this.sopir.rotation.y = Math.PI / 2 + 0.85; this.loko.add(this.sopir);
    }
    Object.assign(this, { antre: [...soal], total: soal.length, level, acara, ke: 0, benar: 0, salah: 0, item: null, jalan: false, usai: false, fase: 'kosong', tx: 26 });
    this.akar.visible = true; this.susun(2); this.rangkaian.position.x = 26;
  }
  susun(n) {
    this.n = n; const pusat = (LOKO + (n - 1) * JARAK - 0.7) / 2;
    this.loko.position.x = -pusat;
    this.gerbong.forEach((w, i) => { w.g.visible = i < n; w.g.position.x = -pusat + LOKO + i * JARAK; });
  }

  soalBaru() {
    const item = this.antre.shift(); if (!item) return this.tamat();
    this.susun(item.suku.length); this.isi = 0; this.keliru = 0; this.sepi = 0; this.fase = 'datang'; this.waktu = 0;
    const bantu = this.ke < this.total / 2; // paruh awal: gerbong memperlihatkan suku yang dicari
    this.gerbong.forEach((w, i) => { w.slot.visible = true; w.bayang.visible = bantu; if (item.suku[i]) { w.bayang.material.map = this.tekstur(suku(item.suku[i])); w.bayang.material.needsUpdate = true; } });
    const opsi = acak([...item.suku, ...pilihanSuku(item, this.level, !bantu)]), warna = acak([0, 1, 2, 3, 4]);
    this.peti.forEach((b, i) => {
      b.keadaan = 'kosong'; b.g.visible = false; if (!opsi[i]) return;
      Object.assign(b, { suku: opsi[i], i, dari: opsi.length, keadaan: 'tunggu', goyang: 0, umur: -i * 0.09 });
      b.g.children[0].material = mat(WARNA[warna[i]]); b.muka.material.map = this.tekstur(suku(opsi[i])); b.muka.material.needsUpdate = true;
    });
    this.item = item; this.ke++; this.acara.soal(item);
  }
  tamat() { this.usai = true; this.item = null; this.p.ledak(0, 5, 1); this.acara.selesai({ salah: this.salah }); }

  letak(b) {
    const tegak = this.p.tegak, rapat = tegak ? Math.min(2.3, 9 / b.dari) : 2.45, s = tegak ? rapat * 0.43 : 0.95;
    return [(b.i - (b.dari - 1) / 2) * rapat, s, tegak ? 3.4 : 3.3, s];
  }

  ketuk(sx, sy) {
    if (!this.item || this.fase !== 'pilih') return;
    let kena = null, dekat = Infinity;
    for (const b of this.peti) {
      if (b.keadaan !== 'tunggu') continue;
      const [x, y, r] = this.diLayar(b), d = Math.max(Math.abs(sx - x), Math.abs(sy - y)) / r;
      if (d < 1.3 && d < dekat) { dekat = d; kena = b; }
    }
    if (!kena) return;
    this.sepi = 0;
    if (kena.suku === this.item.suku[this.isi]) {
      Object.assign(kena, { keadaan: 'terbang', umur: 0, asal: kena.g.position.clone(), slot: this.isi, s0: kena.g.scale.x });
      this.isi++; this.keliru = 0; this.acara.suku(suku(kena.suku));
      if (this.isi === this.n) { this.fase = 'penuh'; this.waktu = 0; }
    } else {
      if (!this.pernah) { this.salah++; this.pernah = true; }
      this.keliru++; kena.goyang = 0.6; this.sepi = -2; this.acara.jawab(false, this.item, suku(kena.suku));
    }
  }
  sasaran() { const b = this.item && this.fase === 'pilih' && this.peti.find((x) => x.keadaan === 'tunggu' && x.suku === this.item.suku[this.isi]); if (!b) return null; const [x, y, r] = this.diLayar(b); return [x, y + r * 0.35]; }
  diLayar(b) {
    const kam = this.p.kam, L = this.v, r = b.g.scale.x, X = (q) => (q.x + 1) / 2 * innerWidth, Y = (q) => (1 - q.y) / 2 * innerHeight;
    L.copy(b.g.position); L.z += r; L.project(kam); const x = X(L), y = Y(L);
    L.copy(b.g.position); L.z += r; L.x += r; L.project(kam); return [x, y, X(L) - x];
  }

  langkah(dt) {
    this.waktu = (this.waktu || 0) + dt; const lama = this.rangkaian.position.x, R = this.rangkaian;
    if (this.jalan && !this.usai) {
      if (this.fase === 'kosong') { this.pernah = false; this.soalBaru(); }
      else if (this.fase === 'datang') { const a = Math.min(1, this.waktu / 1.5); R.position.x = 26 * (1 - a) ** 3; if (a === 1) this.fase = 'pilih'; }
      else if (this.fase === 'pilih') { this.sepi += dt; if (this.sepi > 7) { this.sepi = 0; this.acara.ulang(this.item); } }
      else if (this.fase === 'penuh') { if (this.waktu > 0.75) { this.benar++; this.fase = 'baca'; this.waktu = 0; this.p.ledak(0, 4, 0.5); this.acara.jawab(true, this.item, this.item); } }
      else if (this.fase === 'baca') { const cukup = 1.7 + this.n * 0.75; if (this.waktu > cukup && (!this.p.tahan || this.waktu > cukup + 3)) { if (!this.antre.length) this.tamat(); else { this.fase = 'pergi'; this.waktu = 0; this.acara.berangkat(); } } }
      else if (this.fase === 'pergi') { R.position.x = -9 * this.waktu * this.waktu; if (R.position.x < -26) { this.fase = 'kosong'; R.position.x = 26; this.item = null; this.peti.forEach((b) => { b.g.visible = false; b.keadaan = 'kosong'; }); } }
    }
    const gerak = Math.abs(R.position.x - lama) < 10 ? R.position.x - lama : 0;
    this.roda.forEach(({ g, r }) => (g.rotation.z -= gerak / r));
    R.position.y = Math.sin(this.p.t * 5) * 0.015;
    this.asap.forEach((a, i) => { const u = (this.p.t * 0.55 + i / 4) % 1; a.position.set(-1.35 + u * (0.6 + Math.abs(gerak) * 5), 3.6 + u * 2.2, 0); a.scale.setScalar(0.14 + u * 0.42); a.material.opacity = 0.85 * (1 - u); });
    if (this.sopir) { const k = this.sopir.userData.kepala; k.rotation.z = Math.sin(this.p.t * 2) * 0.05; k.position.y = 1.18 + (this.fase === 'baca' ? Math.abs(Math.sin(this.p.t * 7)) * 0.12 : 0); }

    for (const b of this.peti) {
      if (b.keadaan === 'kosong') continue;
      const G = b.g; b.umur += dt; G.visible = b.umur > 0;
      if (b.keadaan === 'tunggu') {
        const [x, y, z, s] = this.letak(b), a = Math.min(1, Math.max(0.001, b.umur / 0.35)); b.goyang = Math.max(0, b.goyang - dt);
        const pergi = this.fase === 'baca' || this.fase === 'pergi' || this.usai || this.fase === 'penuh';
        b.kecil = Math.max(0.001, Math.min(1, (b.kecil ?? 1) + (pergi ? -5 : 5) * dt));
        const tunjuk = this.keliru >= 2 && this.fase === 'pilih' && b.suku === this.item?.suku[this.isi] ? 1 + Math.abs(Math.sin(this.p.t * 5)) * 0.16 : 1;
        G.position.set(x + Math.sin(b.goyang * 42) * 0.22 * (b.goyang > 0), y * tunjuk, z); G.scale.setScalar(s * halus(a) * tunjuk * b.kecil); G.rotation.set(0, 0, 0);
      } else {
        const w = this.gerbong[b.slot], a = Math.min(1, b.umur / 0.5), h = halus(a), X = R.position.x + w.g.position.x;
        const loncat = this.fase === 'baca' ? Math.max(0, Math.sin((this.waktu - 0.45 - b.slot * 0.62) * 5.5)) * (this.waktu > 0.45 + b.slot * 0.62 && this.waktu < 1.02 + b.slot * 0.62) * 0.55 : 0;
        G.position.set(b.asal.x + (X - b.asal.x) * h, b.asal.y + (2.24 - b.asal.y) * h + Math.sin(a * Math.PI) * 2 + loncat, b.asal.z + (REL - b.asal.z) * h);
        G.scale.setScalar(b.s0 + (0.98 - b.s0) * h); G.rotation.x = (1 - h) * -Math.PI * 2 * (a < 1);
        if (a === 1) w.slot.visible = false;
      }
    }
  }
}
