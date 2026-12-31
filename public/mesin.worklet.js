// Suara mesin: tiap ledakan silinder dihitung satu per satu, lalu lewat pipa knalpot dan peredam. Berjalan di utas audio.
class SuaraMesin extends AudioWorkletProcessor {
  constructor(o) {
    super(); this.s = o.processorOptions; this.rpm = 0; this.tuju = 0; this.gas = 0; this.fase = 0; this.sil = 0; this.keadaan = 'mati'; this.t = 0; this.umur = 9; this.kuat = 0; this.amp = 0; this.n = 0; this.pop = 0; this.siap = true;
    const s = this.s; this.beda = Array.from({ length: s.sil }, (_, i) => 1 + s.kasar * Math.sin(i * 2.4 + 1) * 0.9); this.geser = Array.from({ length: s.sil }, (_, i) => s.kasar * 0.16 * Math.sin(i * 4.1 + 2));
    this.pipa = [s.pipa, s.pipa * 0.61].map((d) => ({ b: new Float32Array(Math.max(8, Math.round(d * sampleRate))), i: 0, l: 0 })); this.lp = [0, 0]; this.hp = [0, 0]; this.ketuk = [0, 0]; this.bodi = [0, 0]; this.d1 = 0; this.fs = 0;
    this.port.onmessage = ({ data }) => { if (data.aksi === 'hidup' && this.keadaan !== 'jalan') { this.keadaan = 'starter'; this.t = 0; } else if (data.aksi === 'mati' && this.keadaan !== 'mati') { this.keadaan = 'padam'; this.t = 0; } else if (data.aksi === 'buang') this.siap = false; else if (data.rpm != null) { if (this.gas > 0.5 && data.gas < 0.2 && this.rpm > s.maks * 0.55 && s.letup) this.pop = s.letup; this.tuju = data.rpm; this.gas = data.gas; } };
  }
  process(_, [[k]]) {
    const s = this.s, dt = 1 / sampleRate, R = Math.random;
    for (let i = 0; i < k.length; i++) {
      this.t += dt; let bakar = 1, starter = 0;
      if (this.keadaan === 'mati') { k[i] = 0; continue; }
      if (this.keadaan === 'starter') { const lama = s.engkol; starter = this.t < 0.06 ? 0 : 1; const denyut = 0.5 + 0.5 * Math.sin(this.t * 2 * Math.PI * s.putarStarter); this.rpm += ((s.diam * 0.28) * (0.75 + 0.5 * denyut) - this.rpm) * dt * 18; bakar = 0.1; this.denyut = denyut; if (this.t > lama) { this.keadaan = 'jalan'; this.t = 0; this.sentak = 1; } }
      else if (this.keadaan === 'padam') { this.rpm -= (s.diam * 0.9 + this.rpm * 1.1) * dt; bakar = Math.max(0.3, 1 - this.t * 1.2); if (this.rpm < 60) { this.keadaan = 'mati'; this.rpm = 0; this.amp = 0; this.port.postMessage('padam'); } }
      else { this.sentak = Math.max(0, (this.sentak ?? 0) - dt * 1.5); const goyang = 1 + s.kasar * 0.035 * Math.sin(this.t * 11) * (this.gas < 0.2 ? 1 : 0.2), t = Math.max(s.diam, this.tuju) * goyang + this.sentak * s.maks * 0.32; this.rpm += (t - this.rpm) * dt * (t > this.rpm ? s.lincah : s.lincah * 0.6); }
      const gas = this.keadaan === 'jalan' ? Math.max(this.gas, this.sentak * 0.8) : 0; this.kuat += (gas - this.kuat) * dt * 14;
      // Ledakan
      const f = this.rpm / 60 * s.sil / s.tak * 2; this.fase += f * dt; if (this.fase >= 1 + this.geser[this.sil]) { this.fase -= 1; this.sil = (this.sil + 1) % s.sil; this.umur = 0; this.amp = bakar * this.beda[this.sil] * (1 + (R() - 0.5) * 0.25 * (1 - this.kuat * 0.6)) * (0.62 + 0.38 * this.kuat); if (this.pop > 0 && R() < 0.3) { this.pop--; this.amp *= 3.4; this.letus = 1; } }
      this.umur += dt; const lebar = Math.min(s.pulsa, 0.55 / Math.max(f, 1)), u = this.umur / lebar, bentuk = u < 6 ? u * Math.exp(1 - u * 1.9) * 1.9 - 0.42 * Math.exp(-u * 0.9) * (u > 0.8 ? 1 : 0) : 0; this.letus = (this.letus ?? 0) * (1 - dt * 40);
      let x = this.amp * (bentuk + (R() * 2 - 1) * Math.exp(-u * 1.3) * (s.desis * (0.3 + 0.25 * this.kuat) + this.letus));
      // Pipa knalpot memantulkan bunyi
      let y = x; for (const p of this.pipa) { const q = p.b[p.i]; p.l += (q - p.l) * 0.42; p.b[p.i] = x - p.l * s.gema; p.i = (p.i + 1) % p.b.length; y += p.l * 0.75; }
      // Peredam: makin digas makin terbuka
      const c = 1 - Math.exp(-2 * Math.PI * (s.redam[0] + (s.redam[1] - s.redam[0]) * this.kuat) * dt); this.lp[0] += (y - this.lp[0]) * c; this.lp[1] += (this.lp[0] - this.lp[1]) * c; let z = this.lp[1] * 0.75 + this.lp[0] * 0.35;
      // Gemuruh badan
      const w = 2 * Math.PI * s.badan * dt; this.bodi[0] += w * (z - this.bodi[1] - this.bodi[0] * 0.5); this.bodi[1] += w * this.bodi[0]; z += this.bodi[0] * 0.5;
      // Ketukan diesel atau klep
      if (s.ketuk) { const e = this.amp * Math.exp(-this.umur * 420) * (0.6 + 0.4 * R()), v = 2 * Math.PI * s.nada * dt; this.ketuk[0] += v * ((R() * 2 - 1) * e * 2.2 - this.ketuk[1] - this.ketuk[0] * 0.35); this.ketuk[1] += v * this.ketuk[0]; z += this.ketuk[0] * s.ketuk * 0.5; }
      if (s.siul) { this.fs += (this.rpm / s.maks * 5200 + 900) * dt; z += Math.sin(this.fs * 6.283) * s.siul * this.kuat * this.rpm / s.maks; }
      if (starter) { this.d1 += (420 + 190 * (1 - this.denyut)) * s.motor * dt; const g = (this.d1 % 1) * 2 - 1; z += (g * 0.4 + Math.sin(this.d1 * 6.283 * 2) * 0.18 + (R() - 0.5) * 0.18) * (0.35 + 0.65 * this.denyut); }
      // Pengeras HP kecil tidak bisa membunyikan nada di bawah 250 Hz, jadi nada tengah dan harmoniknya ditonjolkan.
      this.hp[0] += (z - this.hp[0]) * 0.003; z -= this.hp[0]; this.hp[1] += (z - this.hp[1]) * 1900 * dt; let a = z - this.hp[1]; this.a1 = (this.a1 ?? 0) + (a - (this.a1 ?? 0)) * 1500 * dt; const tajam = a - this.a1; k[i] = Math.tanh((tajam * 3.1 + a * 0.9 + this.hp[1] * 0.22) * s.keras * 0.42) * 0.95;
    }
    return this.siap;
  }
}
registerProcessor('suara-mesin', SuaraMesin);
