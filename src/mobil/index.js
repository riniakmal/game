import * as THREE from 'three';
import './mobil.css';
import { BAGIAN, CAT, MOBIL } from './data.js';
import { Garasi } from './garasi.js';
import { Bebas } from './bebas.js';

const svg = (d) => `<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${d}</svg>`;
const IKON = {
  pintu: svg('<path d="M6 27V13l8-8h12v22z"/><path d="M9.5 14l5.5-5.500h7.500V14z"/><path d="M19 18.500h4"/>'), kap: svg('<path d="M3 24h26v-5l-7-2H10l-7 2z"/><path d="M10 17L5 6l19 5"/><circle cx="9" cy="25" r="3" fill="#fff"/><circle cx="23" cy="25" r="3" fill="#fff"/>'), bagasi: svg('<path d="M4 25V13h15l6 6v6z"/><path d="M19 13l8-8"/><circle cx="10" cy="25.500" r="3" fill="#fff"/><path d="M8 13V9h7v4"/>'),
  lampu: svg('<path d="M16 7c-6 0-10 4-10 9s4 9 10 9z"/><path d="M20 9h8M20 16h8M20 23h8"/>'), klakson: svg('<path d="M4 13h5l11-7v20L9 19H4z"/><path d="M24.500 12q3 4 0 8"/>'), mesin: svg('<path d="M16 5v11"/><path d="M10 8.500a10.500 10.500 0 1 0 12 0"/>'),
  pom: svg('<path d="M6 27V7q0-2 2-2h8q2 0 2 2v20M4 27h16M9 9h6v5H9z"/><path d="M18 16h2q2 0 2 2v4q0 2 2 2t2-2V12l-4-4"/>'), panah: svg('<path d="M16 27V6M7 14l9-9 9 9" stroke-width="4"/>'),
  kamera: svg('<rect x="3" y="10" width="26" height="16" rx="3"/><circle cx="16" cy="18" r="5"/><path d="M11 10l2-4h6l2 4"/>'), kunci: svg('<path d="M20 5a7 7 0 0 0-6.500 9.500L5 23l4 4 8.500-8.500A7 7 0 0 0 27 12l-4 3-5-1-1-5z"/>'), gas: svg('<path d="M16 26V7M7 15l9-9 9 9" stroke-width="4"/>'), rem: svg('<path d="M16 6v19M7 17l9 9 9-9" stroke-width="4"/>'), kiri: svg('<path d="M20 5L9 16l11 11" stroke-width="4.500"/>'), kanan: svg('<path d="M12 5l11 11-11 11" stroke-width="4.500"/>'),
};
const tb = (k, n, i = IKON[k], c = '') => `<button class="alat ${c}" data-a="${k}" aria-label="${n}">${i}<span>${n}</span></button>`;
let G = null, B = null, no = 0, kanvasSiap = false, alat;
const aktif = () => B ?? G;

function siapkanKanvas(kv) {
  if (kanvasSiap) return; kanvasSiap = true;
  kv.addEventListener('pointerdown', (e) => aktif()?.tekan(e)); kv.addEventListener('pointermove', (e) => aktif()?.gerak(e)); for (const n of ['pointerup', 'pointercancel']) kv.addEventListener(n, (e) => aktif()?.lepas(e));
  kv.addEventListener('wheel', (e) => { if (G && !B) { e.preventDefault(); G.perbesar(Math.exp(e.deltaY * 0.001)); } }, { passive: false });
  const T = { ArrowLeft: 'kiri', a: 'kiri', ArrowRight: 'kanan', d: 'kanan', ArrowUp: 'gas', w: 'gas', ArrowDown: 'rem', s: 'rem' }, q = (e) => T[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  addEventListener('keydown', (e) => { if (!B || B.jeda) return; const k = q(e); if (k) { B.kendali[k] = 1; e.preventDefault(); } else if (!e.repeat && e.key === ' ') { e.preventDefault(); B.klakson(); } else if (!e.repeat && e.key.toLowerCase() === 'c') B.gantiKamera(); }); addEventListener('keyup', (e) => { const k = B && q(e); if (k) B.kendali[k] = 0; });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) return; if (B) Object.assign(B.kendali, { kiri: 0, kanan: 0, gas: 0, rem: 0 }); G?.matikanMesin(); });
}
const warnaMobil = (k) => alat.data.catMobil?.[k.id] ?? k.cat;
function pentas(v) {
  const r = alat.game.r; alat.game.luar = v; r.shadowMap.enabled = !!v; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = v ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping; r.toneMappingExposure = 1;
}
/** Tutup mode mobil dan kembalikan panggung ke game utama. */
export function tutupMobil() { B?.tutup(); G?.tutup(); B = G = null; pentas(null); }

export async function bukaGarasi(a) {
  alat = a; const { ui, tampil, klik, data, simpan, ucapkan, bangunkan, efek } = a; siapkanKanvas(document.getElementById('kanvas')); B?.tutup(); B = null; no = Math.max(0, MOBIL.findIndex((m) => m.id === data.mobil));
  tampil('garasi', `<button class="bulat kembali" aria-label="Kembali">‹</button><div class="judul-mobil"><button class="panah" data-g="-1" aria-label="Mobil sebelumnya">‹</button><h2></h2><button class="panah" data-g="1" aria-label="Mobil berikutnya">›</button></div><p class="muat" role="status">Mobil sedang disiapkan…</p>
    <section class="papan"><div class="kam" role="group" aria-label="Kamera"><button data-k="luar">Luar</button><button data-k="sopir">Kursi sopir</button><button data-k="belakang">Kursi belakang</button></div>
    <div class="alat2">${tb('pintu', 'Pintu')}${tb('kap', 'Kap mesin')}${tb('bagasi', 'Bagasi')}${tb('lampu', 'Lampu')}${tb('klakson', 'Klakson')}${tb('mesin', 'Mesin')}</div>
    <div class="cat2">${CAT.map((w) => `<button data-w="${w}" style="--w:${w}" aria-label="Warna cat"></button>`).join('')}</div><button class="utama jalan">Jalan-jalan</button></section><div class="sebut" aria-live="polite"></div>`);
  const $ = (s) => ui.querySelector(s), sebut = (kel, p) => { const [n, f] = BAGIAN[kel] ?? BAGIAN.badan, e = $('.sebut'); if (!e) return; e.textContent = n; e.classList.remove('ada'); void e.offsetWidth; e.classList.add('ada'); if (p) { e.style.left = `${Math.min(innerWidth - 90, Math.max(90, (p.x + 1) / 2 * innerWidth))}px`; e.style.top = `${Math.max(120, (1 - p.y) / 2 * innerHeight - 30)}px`; } else { e.style.left = '50%'; e.style.top = '34%'; } ucapkan({ audio: `audio/mobil/${f}.mp3` }); segar(); };
  const segar = () => { if (!G?.mobil) return; ui.querySelectorAll('[data-a]').forEach((e) => { const k = e.dataset.a; if (['pintu', 'kap', 'bagasi'].includes(k)) { e.disabled = !G.punya(k); e.setAttribute('aria-pressed', Object.entries(G.target).some(([n, v]) => v && n.startsWith(k))); } if (k === 'lampu') e.setAttribute('aria-pressed', !!G.lampu); if (k === 'mesin') e.setAttribute('aria-pressed', !!G.mesin?.nyala); }); ui.querySelectorAll('[data-k]').forEach((e) => { e.setAttribute('aria-pressed', e.dataset.k === G.mode); if (e.dataset.k === 'belakang') e.hidden = !G.adaBelakang; }); ui.querySelectorAll('[data-w]').forEach((e) => e.setAttribute('aria-pressed', e.dataset.w === warnaMobil(MOBIL[no]))); };
  const g = (G ??= new Garasi(a.game)); g.saatSentuh = sebut; pentas(g);
  const muat = async (suara) => { const k = MOBIL[no]; $('h2').innerHTML = `${k.nama}<small>${no + 1} dari ${MOBIL.length}</small>`; $('.muat').hidden = false; $('.muat').textContent = 'Mobil sedang disiapkan…'; if (suara) ucapkan({ audio: `audio/mobil/${k.suara}.mp3` }); data.mobil = k.id; simpan(); try { if (await g.pasang(k, warnaMobil(k)) && G === g && $('.muat')) { $('.muat').hidden = true; segar(); } } catch (e) { console.warn('Mobil gagal dimuat', e); if ($('.muat')) $('.muat').textContent = 'Mobil belum bisa dibuka. Periksa internet, lalu coba lagi.'; } };
  klik('.kembali', () => { tutupMobil(); a.beranda(); }); klik('[data-g]', (e) => { no = (no + +e.dataset.g + MOBIL.length) % MOBIL.length; muat(true); });
  klik('[data-k]', (e) => { if (!g.mobil) return; g.ganti(e.dataset.k); segar(); }); klik('[data-w]', (e) => { (data.catMobil ??= {})[MOBIL[no].id] = e.dataset.w; simpan(); g.cat(e.dataset.w); segar(); });
  ui.querySelectorAll('[data-a]').forEach((e) => e.addEventListener('click', () => { bangunkan(); if (!g.mobil) return; const k = e.dataset.a; if (['pintu', 'kap', 'bagasi'].includes(k)) g.semua(k); else if (k === 'lampu') g.alihLampu(); else if (k === 'klakson') { g.klakson(); return; } else g.alihMesin(); sebut(k); }));
  klik('.jalan', () => { if (g.mobil) jelajah(a); }); await muat(false);
}

async function jelajah(a) {
  const { ui, tampil, klik, data, simpan, efek, ucapkan, kalimat, bangunkan } = a, k = MOBIL[no]; G?.matikanMesin();
  tampil('jelajah', `<button class="bulat kembali" aria-label="Kembali ke garasi">‹</button><div class="laju"><b>0</b><small>km/jam</small></div><div class="tangki" role="meter" aria-label="Bensin" aria-valuemin="0" aria-valuemax="100">${IKON.pom}<span><i></i></span><b>${IKON.panah}</b></div><div class="koin kota"><b></b><span>0</span></div><div class="samping-kanan">${tb('kamera', 'Kamera')}${tb('klakson', 'Klakson')}${tb('lampu', 'Lampu')}${tb('kunci', 'Perbaiki', IKON.kunci, 'betul')}</div>
    <div class="stir"><button data-t="kiri" aria-label="Belok kiri">${IKON.kiri}</button><button data-t="kanan" aria-label="Belok kanan">${IKON.kanan}</button></div><div class="pedal"><button data-t="rem" aria-label="Rem dan mundur">${IKON.rem}<span>Rem</span></button><button data-t="gas" aria-label="Gas">${IKON.gas}<span>Gas</span></button></div><p class="pesan-kota" aria-live="polite"></p><p class="muat" role="status">Kota sedang disiapkan…</p>`);
  const $ = (s) => ui.querySelector(s); $('.betul').hidden = true; await new Promise((r) => setTimeout(r, 60)); if (!$('.laju')) return; let jumlah = 0, tPesan; const pesan = (t, lama = 2600) => { const e = $('.pesan-kota'); if (!e) return; e.textContent = t; e.classList.add('ada'); clearTimeout(tPesan); tPesan = setTimeout(() => e.classList.remove('ada'), lama); };
  const b = new Bebas(a.game, { laju: (v) => { const e = $('.laju b'); if (e && +e.textContent !== v) e.textContent = v; }, koin: (n, t) => { data.koin++; jumlah = n; simpan(); efek.benar(); $('.kota span').textContent = `${n}/${t}`; if (n === t) { efek.menang(); pesan('Semua koin terkumpul!'); kalimat('hebat'); } }, penyok: (v) => { const e = $('.betul'); if (e) e.hidden = !v; }, tangki: (v, arah) => { const e = $('.tangki'); if (!e) return; const p = Math.round(v * 100); if (e.ariaValueNow !== `${p}`) { e.ariaValueNow = p; e.querySelector('i').style.width = `${p}%`; } e.classList.toggle('kurang', v < 0.25); e.querySelector('b').style.rotate = `${arah}rad`; },
    menipis: () => { pesan('Bensin hampir habis! Ikuti panah ke pom bensin', 6000); ucapkan({ audio: 'audio/mobil/isi-bensin.mp3' }); }, mulaiIsi: () => pesan('Mengisi bensin…', 5000), penuh: () => { efek.menang(); pesan('Bensin penuh!'); ucapkan({ audio: 'audio/mobil/bensin-penuh.mp3' }); }, selesai: (n) => { efek.menang(); pesan(n === 'cuci' ? 'Mobilmu bersih lagi!' : 'Mobilmu sudah diperbaiki!'); } });
  B = b; $('.kota span').textContent = `0/${b.dunia.koin.length}`;
  klik('.kembali', () => bukaGarasi(a));
  ui.querySelectorAll('[data-t]').forEach((e) => { const t = e.dataset.t, set = (v) => (ev) => { ev.preventDefault(); bangunkan(); if (v) { try { e.setPointerCapture(ev.pointerId); } catch { /* sentuhan sudah lepas */ } } b.kendali[t] = v; e.classList.toggle('tekan', !!v); }; e.addEventListener('pointerdown', set(1)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, set(0)); e.addEventListener('contextmenu', (ev) => ev.preventDefault()); });
  ui.querySelectorAll('[data-a]').forEach((e) => e.addEventListener('click', () => { bangunkan(); if (!b.mobil) return; const t = e.dataset.a; if (t === 'kamera') { efek.klik(); b.gantiKamera(); } else if (t === 'klakson') b.klakson(); else if (t === 'lampu') e.setAttribute('aria-pressed', b.alihLampu()); else if (b.perbaiki()) { efek.menang(); pesan('Mobilmu sudah diperbaiki!'); } }));
  try { await b.pasang(k, warnaMobil(k)); if (B !== b) return; pentas(b); $('.muat').hidden = true; pesan('Tekan Gas untuk jalan'); } catch (e) { console.warn('Kota gagal dimuat', e); if ($('.muat')) $('.muat').textContent = 'Kota belum bisa dibuka. Periksa internet, lalu coba lagi.'; }
}
if (import.meta.env.DEV) window.__mobil = { get G() { return G; }, get B() { return B; } };
