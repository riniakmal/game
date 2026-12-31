import * as THREE from 'three';
import { bisaDibuka, bukaBagian, buangMobil, muatMobil, nyalakan, pantulan } from './muat.js';
import { Mesin, bunyikan } from './suara.js';

const lerp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), jepit = THREE.MathUtils.clamp;
/** Ruang pamer: putar mobil, duduk di dalam, dan sentuh bagian-bagiannya. */
export class Garasi {
  constructor(game, saatSentuh) {
    this.game = game; this.saatSentuh = saatSentuh; this.kam = new THREE.PerspectiveCamera(40, 1, 0.04, 60); this.scene = new THREE.Scene(); this.mode = 'luar'; this.buka = {}; this.target = {}; this.t = 0; this.jari = new Map(); this.sinar = new THREE.Raycaster();
    this.scene.background = new THREE.Color('#cfd8e0'); this.scene.environment = pantulan(game.r); this.scene.environmentIntensity = 0.42;
    const lampu = new THREE.DirectionalLight('#fff6e6', 2.4); lampu.position.set(3.5, 8, -4); lampu.castShadow = true; lampu.shadow.mapSize.set(1024, 1024); lampu.shadow.radius = 5; lampu.shadow.bias = -0.0006; lampu.shadow.normalBias = 0.02; Object.assign(lampu.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 18 }); this.scene.add(lampu, new THREE.HemisphereLight('#ffffff', '#8d939b', 0.35));
    this.dalam = new THREE.PointLight('#fff1dc', 0, 3.2, 1.6); this.scene.add(this.dalam); this.ruangan();
  }
  ruangan() {
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#b9c0c7'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '70,80,92'},.05)`; x.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); } x.strokeStyle = '#98a1aa'; x.lineWidth = 3; x.strokeRect(0, 0, 512, 512);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 14); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const lantai = new THREE.Mesh(new THREE.CircleGeometry(21, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.34, metalness: 0.05 })); lantai.position.y = -0.04; lantai.receiveShadow = true; this.scene.add(lantai);
    const dd = document.createElement('canvas'); dd.width = 1024; dd.height = 128; const y = dd.getContext('2d'); const gr = y.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#dfe6ec'); gr.addColorStop(0.75, '#c3ccd5'); gr.addColorStop(0.76, '#1d4f7c'); gr.addColorStop(0.84, '#1d4f7c'); gr.addColorStop(0.85, '#8e99a4'); y.fillStyle = gr; y.fillRect(0, 0, 1024, 128); for (let i = 0; i < 16; i++) { y.fillStyle = '#ffffff'; y.fillRect(i * 64 + 10, 14, 44, 5); y.fillStyle = '#aab4be'; y.fillRect(i * 64, 0, 2, 128); }
    const dt = new THREE.CanvasTexture(dd); dt.wrapS = THREE.RepeatWrapping; dt.repeat.x = 2; dt.colorSpace = THREE.SRGBColorSpace; this.scene.add(new THREE.Mesh(new THREE.CylinderGeometry(20, 20, 9, 48, 1, true), new THREE.MeshBasicMaterial({ map: dt, side: THREE.BackSide })).translateY(4.5));
    const piring = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.02, 0.08, 64), new THREE.MeshStandardMaterial({ color: '#2b3138', roughness: 0.42, metalness: 0.4 })); piring.position.y = -0.041; piring.receiveShadow = true; this.piring = piring; this.scene.add(piring);
  }
  async pasang(k, warna) {
    const no = (this.no = (this.no ?? 0) + 1); const g = await muatMobil(k, warna); if (no !== this.no) { buangMobil(g); return false; }
    this.matikanMesin(); if (this.mobil) buangMobil(this.mobil); this.mobil = g; this.buka = {}; this.target = {}; this.putarRoda = 0; this.belok = 0; this.goyang = 0; this.lampu = false; this.turunKaca = {}; g.updateMatrixWorld(true); this.scene.add(g); const u = g.userData.ukuran; this.piring.scale.set(Math.max(u.z, u.x) * 0.6, 1, Math.max(u.z, u.x) * 0.6);
    g.position.y = 0; this.yaw = -0.7; this.pitch = 0.24; this.zoom = 1; this.sentuhan = false; this.ganti(this.mode === 'belakang' && !g.userData.mataB ? 'sopir' : this.mode); this.masuk = 1; return true;
  }
  ganti(mode) { this.mode = mode; this.lihatY = mode === 'luar' ? 0 : -0.16; this.lihatX = 0; this.zoomDalam = 1; }
  get adaBelakang() { return !!this.mobil?.userData.mataB; }
  cat(w) { this.mobil?.userData.cat.forEach((m) => m.color.set(w)); }
  alihkan(n, v = !this.target[n]) { if (this.target[n] === v || !this.mobil) return; this.target[n] = v; const geser = this.mobil.userData.data.gerak[n]?.[0] === 'geser'; if (geser) bunyikan.geser(); else if (v) bunyikan.buka(); }
  /** Buka atau tutup sekelompok bagian: 'pintu', 'kap', 'bagasi'. */
  semua(kel) { const n = bisaDibuka(this.mobil).filter((x) => x.startsWith(kel)), v = !n.some((x) => this.target[x]); n.forEach((x) => this.alihkan(x, v)); return v; }
  punya(kel) { return !!this.mobil && bisaDibuka(this.mobil).some((x) => x.startsWith(kel)); }
  alihLampu() { this.lampu = !this.lampu; bunyikan.klik(); return this.lampu; }
  alihMesin() { if (this.mesin?.nyala) { this.matikanMesin(); return false; } this.mesin = new Mesin(this.mobil.userData.data.id); this.mesin.hidup(); this.gas = 0; this.putaran = 0; return true; }
  matikanMesin() { this.mesin?.buang(); this.mesin = null; this.digas = false; }
  /** Tahan untuk menggas; mesin dihidupkan dulu bila masih mati. */
  gasTahan(v) { if (v && !this.mesin) this.alihMesin(); this.digas = v; }
  klakson() { this.goyang = 0.6; return bunyikan.klakson(this.mobil.userData.data.klakson); }

  tekan(e) { this.jari.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }); this.sentuhan = true; if (this.jari.size > 1) this.banyak = true; }
  gerak(e) {
    const j = this.jari.get(e.pointerId); if (!j) return; const dx = e.clientX - j.x, dy = e.clientY - j.y;
    if (this.jari.size === 2) { const [a, b] = [...this.jari.values()], l = Math.hypot(a.x - b.x, a.y - b.y); j.x = e.clientX; j.y = e.clientY; const m = Math.hypot(a.x - b.x, a.y - b.y); this.perbesar(l / Math.max(m, 1)); return; }
    j.x = e.clientX; j.y = e.clientY; const s = 5.5 / Math.min(innerWidth, 900);
    if (this.mode === 'luar') { this.yaw -= dx * s; this.pitch = jepit(this.pitch + dy * s * 0.7, 0.02, 1.35); } else { this.lihatX += dx * s * 0.75; this.lihatY = jepit(this.lihatY + dy * s * 0.6, -1.2, 0.9); }
  }
  perbesar(f) { if (this.mode === 'luar') this.zoom = jepit(this.zoom * f, 0.45, 1.6); else this.zoomDalam = jepit(this.zoomDalam * f, 0.5, 1.15); }
  lepas(e) { const j = this.jari.get(e.pointerId); this.jari.delete(e.pointerId); const banyak = this.banyak; if (!this.jari.size) this.banyak = false; if (!j || banyak || e.type === 'pointercancel' || Math.hypot(e.clientX - j.x0, e.clientY - j.y0) > 12 || performance.now() - j.t > 700) return; this.ketuk(e.clientX, e.clientY); }
  ketuk(x, y) {
    if (!this.mobil) return; this.sinar.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), this.kam); const semua = this.sinar.intersectObject(this.mobil, true); if (!semua.length) return;
    // Dari luar, kaca depan/belakang tembus: anak bisa menyentuh setir dan kursi di baliknya.
    let k = semua[0]; const milik = (h) => h.object.userData.bagian ?? 'badan'; if (k.object.material.name === 'kaca' && !milik(k).startsWith('pintu') && semua[1]) k = semua.find((h) => h.object.material.name !== 'kaca') ?? k; const n = milik(k), kaca = k.object.material.name === 'kaca';
    let kel = n.replace(/_.*/, ''); if (kel === 'sein') kel = 'lampu';
    if (kaca && kel === 'pintu') { kel = 'kaca'; const i = `${n}`; this.turunKaca[i] = !this.turunKaca[i]; bunyikan.kaca(); }
    else if (['pintu', 'kap', 'bagasi'].includes(kel)) this.alihkan(n); else if (kel === 'roda') { this.putarRoda = 14; bunyikan.putar(); } else if (kel === 'setir') { this.belok = 1; this.klakson(); } else if (kel === 'lampu') this.alihLampu(); else if (kel === 'dasbor') bunyikan.klik(); else if (kel === 'mesin') this.goyang = 0.8; else if (kel === 'jok') { this.lompat = 1; bunyikan.krucil(); }
    this.saatSentuh(kel, k.point.clone().project(this.kam));
  }

  langkah(dt) {
    this.t += dt; const g = this.mobil; if (!g) return; const u = g.userData;
    for (const n of bisaDibuka(g)) { const v = this.buka[n] ?? 0, t = this.target[n] ? 1 : 0; if (v === t) continue; const b = t > v ? Math.min(1, v + dt * 1.25) : Math.max(0, v - dt * 1.7); this.buka[n] = b; bukaBagian(g, n, b); if (b === 0) { bunyikan.tutup(); this.goyang = Math.max(this.goyang, 0.35); } }
    for (const [n, turun] of Object.entries(this.turunKaca)) u.bagian[n]?.traverse((o) => { if (o.isMesh && o.material.name === 'kaca') o.position.y = lerp(o.position.y, turun ? -0.4 : 0, 4, dt); });
    this.putarRoda = Math.max(0, this.putarRoda - dt * 7); u.roda.forEach((r) => { r.rotation.order = 'YXZ'; r.rotation.x -= this.putarRoda * dt; if (r.name[5] === 'd') r.rotation.y = lerp(r.rotation.y, Math.sin(this.t * 5) * 0.4 * this.belok, 8, dt); }); this.belok = Math.max(0, this.belok - dt * 0.5);
    if (u.bagian.setir) { const s = u.bagian.setir; s.userData.q ??= s.quaternion.clone(); s.quaternion.copy(s.userData.q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0.36, 0.93), Math.sin(this.t * 5) * 0.9 * this.belok)); }
    if (u.bagian.jok) { this.lompat = Math.max(0, (this.lompat ?? 0) - dt * 2.2); u.bagian.jok.position.y = Math.abs(Math.sin(this.lompat * Math.PI * 2)) * 0.05 * this.lompat; }
    this.goyang = Math.max(0, this.goyang - dt); this.masuk = Math.max(0, this.masuk - dt * 2.5); const getar = this.mesin?.nyala ? Math.sin(this.t * 60) * (0.0012 + 0.002 * (this.putaran ?? 0)) : 0; g.position.y = getar; g.rotation.z = Math.sin(this.t * 22) * 0.006 * this.goyang; if (u.bagian.mesin) u.bagian.mesin.rotation.z = getar * 6;
    if (this.mesin) { const w = this.mesin.w; this.putaran = this.digas ? Math.min(1, this.putaran + dt * w.lincah * 0.13) : Math.max(0, this.putaran - dt * w.lincah * 0.16); this.mesin.atur(w.diam + (w.maks - w.diam) * this.putaran * (this.putaran > 0.97 ? 0.94 + 0.06 * Math.sign(Math.sin(this.t * 70)) : 1), this.digas ? 1 : 0.04); }
    for (const [n, v] of [['lampu_dpn', 3.2], ['lampu_blk', 2.4], ['sein_dpn', 0], ['sein_blk', 0]]) nyalakan(g, n, this.lampu ? v || (Math.sin(this.t * 9) > 0 ? 2 : 0) : 0);
    const luar = this.mode === 'luar'; this.dalam.intensity = luar ? 0.8 : 2.6; this.dalam.position.set(0, u.kotak.max.y - 0.28, u.mata.z + 0.35);
    // Kamera
    const c = this.kam, tegak = innerWidth < innerHeight; c.aspect = innerWidth / innerHeight;
    if (luar) {
      if (!this.sentuhan) this.yaw += dt * 0.22; const L = Math.max(u.ukuran.z, u.ukuran.y * 1.6), h = u.ukuran.y * 0.48, hf = tegak ? 34 : 46; c.fov = 2 * Math.atan(Math.tan(hf * Math.PI / 360) / Math.min(c.aspect, 2)) * 180 / Math.PI;
      const R = (L * 0.62 / Math.tan(hf * Math.PI / 360) + L * 0.18) * this.zoom * (1 + this.masuk * 0.35), rr = Math.min(R, 19); c.position.set(Math.sin(this.yaw) * Math.cos(this.pitch) * rr, h + Math.sin(this.pitch) * rr, -Math.cos(this.yaw) * Math.cos(this.pitch) * rr); c.position.y = Math.max(0.12, c.position.y); c.lookAt(0, h, 0);
    } else { const m = this.mode === 'belakang' ? u.mataB : u.mata; c.fov = (tegak ? 86 : 66) * this.zoomDalam; c.position.copy(m); c.rotation.set(this.lihatY, this.lihatX, 0, 'YXZ'); }
    // Geser gambar supaya mobil tidak tertutup tombol: ke atas di layar tegak, ke kiri di layar mendatar.
    if (luar) { const w = innerWidth, q = innerHeight; tegak ? c.setViewOffset(w, q, 0, q * 0.1, w, q) : c.setViewOffset(w, q, w * 0.17, 0, w, q); } else tegak ? c.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.13, innerWidth, innerHeight) : c.setViewOffset(innerWidth, innerHeight, innerWidth * 0.17, 0, innerWidth, innerHeight); u.bahan.forEach((m) => { if (m.name === 'kaca') m.opacity = luar ? 0.3 : 0.12; }); c.updateProjectionMatrix();
  }
  tutup() { this.matikanMesin(); if (this.mobil) buangMobil(this.mobil); this.mobil = null; this.no = (this.no ?? 0) + 1; }
}
