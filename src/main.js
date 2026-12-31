import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-800.css';
import '@fontsource/scheherazade-new/arabic-700.css';
import './style.css';
import { Balapan } from './balapan.js';
import { TOPIK, buatSoal, suku } from './materi.js';
import { JILID, urai } from './buku.js';
import { aman, namaAnak } from './nama.js';
import { catat, catatWaktu, htmlLaporan, teksLaporan } from './laporan.js';
import { suasanaMusik } from './musik.js';
import { adaVersiBaru, apel, bisaPasang, pasang, siapkanAplikasi, terpasang } from './aplikasi.js';
import { aturMusik, bangunkan, diam, efek, kalimat, rangkai, siapkan, ucapkan } from './suara.js';

const WARNA = [['#ff4b3e', 0], ['#2f7df6', 0], ['#ffc21f', 0], ['#ff6fae', 30], ['#22c08b', 60], ['#7c4dff', 100]];
const KUNCI = 'balap-pintar-v1';
const SEMUA_TERBUKA = true; // masa uji coba: semua level bisa langsung dimainkan. false = level terbuka setelah level sebelumnya selesai
const awal = { karakter: 'hasan', warna: '#ff4b3e', punya: [], koin: 0, bintang: {}, lemah: {}, tahu: {}, musik: true };
const PUJIAN = [['Masya Allah!', 'masyaallah'], ['Pintar!', 'pintar'], ['Bagus!', 'bagus'], ['Mantap!', 'mantap'], ['Luar biasa!', 'luarbiasa']].map(([teks, f]) => ({ teks, audio: `audio/puji/${f}.mp3` }));
let data = structuredClone(awal);
try { data = { ...data, ...JSON.parse(localStorage.getItem(KUNCI) || '{}') }; } catch { /* penyimpanan diblokir: progres hanya selama sesi */ }
const simpan = () => { try { localStorage.setItem(KUNCI, JSON.stringify(data)); } catch { /* abaikan */ } };

aturMusik(data.musik);

const ui = document.getElementById('ui');
const game = new Balapan(document.getElementById('kanvas'));
let layar = '', sesi = 0, ulangiSoal = null, hening = false; // hening: tanpa musik selama membaca buku

/** Satu langkah riwayat, supaya tombol kembali HP tidak langsung menutup game. */
const jagaKembali = () => { if (!history.state?.jaga) history.pushState({ jaga: 1 }, ''); };
function tampil(nama, html) { layar = nama; if (nama !== 'beranda') jagaKembali(); if (['rak', 'buku', 'level', 'kenalan', 'main', 'hasil', 'lap'].includes(nama)) keluarKelas(); suasanaMusik(nama === 'main' ? 'main' : 'menu'); if ((nama === 'buku') !== hening) { hening = nama === 'buku'; aturMusik(data.musik && !hening); } ui.className = nama; ui.innerHTML = html; }
const $ = (s) => ui.querySelector(s);
const klik = (s, f) => ui.querySelectorAll(s).forEach((e) => e.addEventListener('click', () => { bangunkan(); efek.klik(); f(e); }));
const label = (i) => `<span ${i.arab ? 'class="arab" lang="ar" dir="rtl"' : ''}>${i.label}</span>`;
const bintang = (n) => [1, 2, 3].map((i) => `<i class="${i <= n ? 'ya' : ''}">★</i>`).join('');
const koin = () => `<div class="koin" aria-label="${data.koin} koin"><b></b>${data.koin}</div>`;
const tombolMusik = () => `<button class="bulat musik" aria-label="Musik" aria-pressed="${data.musik}"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12 24V7l14-3v17" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round"/><circle cx="8.5" cy="24" r="4" fill="currentColor"/><circle cx="22.5" cy="21" r="4" fill="currentColor"/>${data.musik ? '' : '<path d="M4 4l24 24" stroke="#e8432f" stroke-width="4" stroke-linecap="round"/>'}</svg></button>`;
const pasangMusik = () => klik('.musik', (e) => { data.musik = !data.musik; simpan(); aturMusik(data.musik); e.outerHTML = tombolMusik(); pasangMusik(); });
const kembali = '<button class="bulat kembali" aria-label="Kembali">‹</button>';

// Dunia terbuka dan garasi ada di berkas terpisah; belajar tetap bisa kalau berkas itu gagal dimuat.
const dunia = () => import('./mobil/index.js'), alat = () => ({ ui, game, tampil, klik, data, simpan, beranda, sekolah, efek, ucapkan, kalimat, bangunkan, koin, tombolMusik, pasangMusik, tentang, gerbangOrtu, bisaPasang, pasang });
let dariDunia = false; // keluar dari sekolah kembali ke pintu sekolah, atau ke layar awal
async function beranda() {
  if (adaVersiBaru()) return location.reload(); // pembaruan dipasang di sela permainan, tidak pernah di tengahnya
  const s = ++sesi; diam(); game.keMenu(); dariDunia = false;
  try { const m = await dunia(); if (s === sesi) await m.bukaBeranda(alat()); } catch (e) { console.warn('Dunia gagal dibuka', e); if (s === sesi) sekolah(); }
}

/** Ruang kelas: pilih pelajaran. masuk = baru datang dari dunia atau layar awal. */
function sekolah(masuk) {
  if (typeof masuk === 'boolean') dariDunia = masuk; const s = ++sesi; diam(); game.keMenu(); game.pakaiKart(data.karakter, data.warna);
  tampil('sekolah', `${kembali}${koin()}
    <section class="panel"><h2>${data.nama ? `${aman(namaAnak(data))}, mau` : 'Mau'} belajar apa?</h2>
      <button class="iqro" aria-label="Belajar Iqro"><span class="ikon arab" aria-hidden="true">إِقْ</span>Belajar Iqro</button>
      <div class="topik">
        ${Object.entries(TOPIK).map(([k, t]) => `<button data-t="${k}" style="--w:${t.warna}"><span class="ikon ${k === 'hijaiyah' ? 'arab' : ''}">${t.ikon}</span>${t.nama}</button>`).join('')}
      </div>
      <p class="ket-cat">Warna mobil balap</p><div class="baris cat">
        ${WARNA.map(([w, h]) => { const buka = !h || data.punya.includes(w); return `<button data-w="${w}" data-h="${h}" style="--w:${w}" aria-pressed="${data.warna === w}" aria-label="Warna mobil${buka ? '' : `, ${h} koin`}" class="${buka ? '' : 'kunci'}">${buka ? '' : h}</button>`; }).join('')}
      </div>
    </section>`);
  klik('[data-w]', (e) => {
    const { w, h } = e.dataset;
    if (e.classList.contains('kunci')) {
      if (data.koin < +h) { e.classList.remove('goyang'); void e.offsetWidth; e.classList.add('goyang'); efek.salah(); return; }
      data.koin -= +h; data.punya = [...data.punya, w]; efek.menang();
    }
    data.warna = w; simpan(); sekolah();
  });
  klik('[data-t]', (e) => pilihLevel(e.dataset.t)); klik('.iqro', rakBuku); klik('.kembali', () => { if (!dariDunia) return beranda(); sesi++; dunia().then((m) => m.bukaDunia(alat(), 'sekolah')); });
  dunia().then((m) => m.latarKelas(alat(), () => s === sesi && layar === 'sekolah')).catch(() => {}); if (typeof masuk === 'boolean' && navigator.userActivation?.hasBeenActive) ucapkan({ audio: 'audio/mobil/pilih-pelajaran.mp3' });
}
/** Pelajaran memakai panggung kartun sendiri. */
function keluarKelas() { if (game.luar) dunia().then((m) => { if (layar !== 'sekolah' && layar !== 'beranda') m.tutupMobil(); }); }

function tentang() {
  const d = document.createElement('div'); d.className = 'tirai';
  d.innerHTML = `<div class="panel tentang"><h2>Tentang</h2>
    <p><b>Suara hijaiyah:</b> rekaman santri Pondok Tahfidz Yanbu'ul Qur'an Menawan, Kudus. Dataset "Pelafalan Huruf Hijaiyah" oleh Reinjin, lisensi AFL-3.0, telah disunting. Huruf mati dan tanwin: dataset "makharij-huruf" oleh mark-muhammad, lisensi MIT. Ayat: bacaan Atcovi di Wikimedia Commons, bebas dipakai (CC0); teks ayat dari Al-Qur’an Kemenag.</p>
    <p><b>Belajar Iqro:</b> urutan belajarnya mengikuti metode Iqro’ karya KH. As’ad Humam (AMM Yogyakarta). Halaman latihannya disusun sendiri; ini bukan buku resmi terbitan AMM.</p>
    <p><b>Suara Indonesia:</b> dibuat oleh komputer dengan Supertonic 3 dan Chatterbox, bukan suara orang.</p>
    <p><b>Peta Ciburial:</b> jalan dan bangunan © kontributor <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> (ODbL); tinggi tanah dari Terrain Tiles (SRTM, NASA/USGS, dan sumber lain). Rumah, sekolah, pom bensin, bengkel, toko, dan lapangan lompat ditambahkan untuk permainan.</p>
    <p><b>Mobil dan motor 3D:</b> karya Daniel Zhabotinsky, ProPolyModels, agungkuncoro13021986, 3d.tech, e-restrepo1114, TiqKai, Bandit.545 (Sketchfab), serta Eric Chadwick, DGG, dan Unity Fan (Khronos glTF Sample Assets), lisensi CC BY 4.0, telah diubah. <a href="mobil/KREDIT.txt" target="_blank" rel="noopener">Daftar lengkap</a>. Tidak ada hubungan dengan merek mana pun.</p>
    <p><b>Orang 3D:</b> Microsoft Rocketbox, lisensi MIT, telah diubah. <a href="orang/LISENSI-ROCKETBOX.txt" target="_blank" rel="noopener">Lisensi</a>. Helm: amboakara dan zeleniy89 (Sketchfab), CC BY 4.0, telah diubah. <a href="orang/LISENSI-HELM.txt" target="_blank" rel="noopener">Rincian</a>.</p>
    <p><b>Foto permukaan jalan, tanah, dan dinding:</b> Poly Haven, bebas dipakai (CC0). <a href="dunia/LISENSI.txt" target="_blank" rel="noopener">Rincian</a>.</p>
    ${terpasang() ? '' : `<p><b>Pasang di HP:</b> ${apel ? 'di Safari, sentuh tombol Bagikan, lalu “Tambahkan ke Layar Utama”.' : 'buka menu browser, lalu pilih “Instal aplikasi” atau “Tambahkan ke layar utama”.'} Setelah itu game bisa dimainkan tanpa internet.</p>`}
    <button class="utama tutup">Tutup</button></div>`;
  ui.append(d); klik('.tutup', () => d.remove());
}

/** Enam jilid; yang belum punya rekaman tetap tampak, supaya jelas urutannya. */
function rakBuku() {
  sesi++; diam(); game.keMenu(); const b = data.buku ?? {};
  tampil('rak', `${kembali}<section class="panel" style="--w:#0d7f72"><h2>Belajar Iqro</h2>
    <div class="peta">${JILID.map((j, n) => `<button data-j="${n}" ${j.hal ? '' : 'disabled'}><strong>${j.nama}</strong><small>${j.ket}</small><small class="sampai">${!j.hal ? 'Segera hadir' : b[n] ? `Halaman ${b[n] + 1} dari ${j.hal.length}` : `${j.hal.length} halaman`}</small></button>`).join('')}</div></section>`);
  klik('.kembali', sekolah); klik('[data-j]', (e) => bukaBuku(+e.dataset.j, b[e.dataset.j] ?? 0));
}
/** Kecilkan huruf satu halaman sampai baris terlebar muat; semua baris tetap sama besar. */
function muatkan() {
  const b = [...ui.querySelectorAll('.larik:not(.baru) .arab')]; b.forEach((x) => (x.style.fontSize = '')); if (!b.length) return;
  for (let px = parseFloat(getComputedStyle(b[0]).fontSize); px > 24 && b.some((x) => x.scrollWidth > x.clientWidth); px -= 1) b.forEach((x) => (x.style.fontSize = `${px - 1}px`));
}
addEventListener('resize', muatkan);
/** Satu halaman buku: sentuh huruf untuk mendengar bunyinya, atau tombol suara untuk satu baris. */
function bukaBuku(n, no) {
  const J = JILID[n], H = J.hal[no], akhir = no === J.hal.length - 1; diam(); (data.buku ??= {})[n] = no; simpan();
  const unit = [], baris = (isi, kelas = '') => {
    const awalan = unit.length, kata = isi.map((k) => `<span class="kata ${k.length > 1 || H.baru ? 'lepas' : ''}">${k.flatMap(urai).map((u) => { unit.push({ ...u, n: unit.length }); return `<button class="huruf ${u.ayat ? 'ayat' : ''} ${u.tampil.startsWith('\u200D') ? '' : 'awal'} ${u.tampil.endsWith('\u200D') ? '' : 'akhir'}" data-u="${unit.length - 1}">${u.tampil}</button>`; }).join('')}</span>`);
    return `<div class="larik ${kelas} ${H.surah ? 'surah' : ''}"><button class="dengarkan" data-dari="${awalan}" data-sampai="${unit.length}" aria-label="Dengarkan baris ini"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 18h8l12-10v32L16 30H8z" fill="currentColor"/><path d="M34 16q6 8 0 16" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg></button><div class="arab" lang="ar" dir="rtl">${kata.join('')}</div></div>`;
  };
  tampil('buku', `<div class="lembar"><header><button class="bulat kembali" aria-label="Kembali">‹</button><div><h2>${J.nama}</h2><p>${H.judul}</p></div><b class="nomor" aria-label="Halaman ${no + 1} dari ${J.hal.length}">${no + 1}<small>/${J.hal.length}</small></b></header>
    <main>${H.baru ? baris(H.baru, 'baru') : ''}${H.baris.map((x) => baris(x)).join('')}</main>
    <footer><button class="utama maju-hal">${akhir ? 'Selesai' : '‹ Berikutnya'}</button><button class="kedua mundur-hal" ${no ? '' : 'disabled'}>Sebelumnya ›</button></footer></div>`);
  siapkan(unit); muatkan(); document.fonts.load('700 40px "Scheherazade New"', 'بَ').then(muatkan).catch(() => {});
  const nyala = (x) => { ui.querySelector('.huruf.aktif')?.classList.remove('aktif'); if (x) ui.querySelector(`[data-u="${x.n}"]`)?.classList.add('aktif'); };
  const bunyikan = async (daftar) => { const s = ++sesi; await rangkai(daftar, 60, nyala); if (s === sesi && layar === 'buku') nyala(); };
  // Tanpa bunyi klik: di buku yang terdengar hanya bacaannya.
  ui.querySelectorAll('.huruf').forEach((e) => e.addEventListener('click', () => bunyikan([unit[e.dataset.u]])));
  ui.querySelectorAll('.dengarkan').forEach((e) => e.addEventListener('click', () => bunyikan(unit.slice(+e.dataset.dari, +e.dataset.sampai))));
  klik('.kembali', rakBuku); klik('.mundur-hal', () => bukaBuku(n, no - 1));
  klik('.maju-hal', () => { if (!akhir) return bukaBuku(n, no + 1); data.buku[n] = 0; simpan(); rakBuku(); efek.menang(); kalimat('hebat'); });
}

/** Perkalian sederhana, supaya anak tidak masuk (dan menghapus progres) tanpa sengaja. */
function gerbangOrtu() {
  const a = 3 + Math.floor(Math.random() * 6), b = 6 + Math.floor(Math.random() * 4), d = document.createElement('div'); d.className = 'tirai';
  d.innerHTML = `<form class="panel gerbang"><h2>Khusus orang tua</h2><label for="jawab">Berapa ${a} × ${b}?</label><input id="jawab" inputmode="numeric" autocomplete="off" maxlength="3"><p class="ket" aria-live="polite"></p><button class="utama">Buka laporan</button><button type="button" class="kedua batal">Batal</button></form>`;
  ui.append(d); const isian = d.querySelector('input'); isian.focus();
  d.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); if (+isian.value === a * b) laporan(); else { d.querySelector('.ket').textContent = 'Belum tepat, coba lagi.'; isian.select(); } });
  klik('.batal', () => d.remove());
}
function laporan() {
  sesi++; diam(); tampil('lap', htmlLaporan(data)); ui.scrollTop = 0;
  klik('.tutup-laporan', beranda); klik('.latih', (e) => { game.keMenu(); kenalan(e.dataset.t, +e.dataset.i); });
  const ket = $('.grafik + .ket'); ui.querySelectorAll('.kolom').forEach((k) => ['click', 'pointerenter', 'focus'].forEach((n) => k.addEventListener(n, () => { ui.querySelector('.kolom.pilih')?.classList.remove('pilih'); k.classList.add('pilih'); ket.textContent = k.dataset.ket; })));
  const pesan = $('.pesan');
  klik('.bagikan', async () => {
    const text = teksLaporan(data);
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); pesan.textContent = 'Ringkasan disalin. Tempel di WhatsApp atau catatan.'; } }
    catch (e) { if (e.name !== 'AbortError') pesan.textContent = 'Browser ini tidak mengizinkan berbagi dari halaman ini.'; }
  });
  klik('.hapus', (e) => {
    if (!e.classList.contains('yakin')) { e.classList.add('yakin'); e.textContent = 'Ya, hapus semuanya'; pesan.textContent = 'Bintang, koin, warna mobil, dan catatan akan hilang. Tidak bisa dikembalikan.'; return; }
    for (const k of Object.keys(data)) delete data[k]; Object.assign(data, structuredClone(awal)); simpan(); beranda();
  });
}
setInterval(() => { if (layar === 'main' && !game.jeda && !document.hidden) { catatWaktu(data, 5); simpan(); } }, 5000);

const bagianAktif = {};
function pilihLevel(t, bag = bagianAktif[t] ?? 0) {
  const T = TOPIK[t], b = data.bintang[t] || [];
  if (T.bagian) bagianAktif[t] = bag;
  tampil('level', `${kembali}${koin()}
    <section class="panel" style="--w:${T.warna}">
      <h2>${T.nama}</h2>
      ${T.bagian ? `<div class="tab">${T.bagian.map(([a, n], i) => `<button data-b="${i}" aria-pressed="${i === bag}"><span class="${t === 'hijaiyah' ? 'arab" dir="rtl' : 'latin'}">${a}</span><small>${n}</small></button>`).join('')}</div>` : ''}
      <div class="peta">${T.level.map((l, i) => {
        if (T.bagian && l.bagian !== bag) return '';
        // Level pertama tiap bagian selalu terbuka, supaya bisa mulai dari kemampuan anak.
        const buka = SEMUA_TERBUKA || i === 0 || T.level[i - 1].bagian !== l.bagian || b[i - 1] > 0;
        return `<button data-i="${i}" ${buka ? '' : 'disabled'} aria-label="Level ${T.bagian ? i - T.level.findIndex((x) => x.bagian === bag) + 1 : i + 1}${buka ? '' : ', terkunci'}"><strong ${l.baru[0].arab ? 'class="arab" dir="rtl"' : ''}>${buka ? l.judul : '🔒'}</strong><span class="bintang">${bintang(b[i] || 0)}</span></button>`;
      }).join('')}</div>
    </section>`);
  klik('.kembali', sekolah);
  klik('[data-b]', (e) => pilihLevel(t, +e.dataset.b));
  klik('[data-i]', (e) => kenalan(t, +e.dataset.i));
}

/** Dengarkan dulu semua huruf baru, baru balapan. */
function kenalan(t, i) {
  const T = TOPIK[t], l = T.level[i]; if (T.bagian) bagianAktif[t] = l.bagian;
  siapkan([...l.baru, ...l.ulang, ...(l.kereta ? l.baru.flatMap((x) => x.suku.map(suku)) : [])]);
  tampil('kenalan', `${kembali}
    <section class="panel" style="--w:${T.warna}">
      <h2>Sentuh dan dengarkan</h2>
      <div class="kartu ${l.campur ? 'tiga' : l.baru.length > 6 ? 'banyak' : ''}">${l.baru.map((x, j) => `<button data-j="${j}"><strong>${x.suku ? x.suku.map((s) => `<span class="suku">${s}</span>`).join('') : x.ucapJawab ? x.nama.split(' = ')[0] : label(x)}</strong><small>${x.suku1 ? '' : x.suku ? `<span class="besar">${x.gambar}</span>` : x.arab ? x.nama : x.ucapJawab ? x.gambar : t === 'angka' ? x.nama : `${x.gambar} ${x.nama}`}</small></button>`).join('')}</div>
      <div class="baris pilih">${l.kereta ? '<button class="utama" data-g="kereta"><b aria-hidden="true">🚂</b>Kereta kata</button>' : `<button class="utama" data-g="balap"><b aria-hidden="true">🏎️</b>Balapan</button><button class="utama biru" data-g="balon"><b aria-hidden="true">🎈</b>Balon</button>`}</div>
    </section>`);
  klik('.kembali', () => { diam(); pilihLevel(t); });
  klik('[data-j]', (e) => { ui.querySelectorAll('.kartu .aktif').forEach((x) => x.classList.remove('aktif')); e.classList.add('aktif', 'dengar'); ucapkan(l.baru[e.dataset.j], { jawab: true }); });
  klik('[data-g]', (e) => bermain(t, i, e.dataset.g));
}

async function bermain(t, i, jenis) {
  const balon = jenis === 'balon', kereta = jenis === 'kereta', mini = balon || kereta;
  const T = TOPIK[t], l = T.level[i], s = ++sesi, lemah = (data.lemah[t] ??= {});
  const soal = buatSoal(l, lemah);
  await Promise.all([document.fonts.load('700 100px "Scheherazade New"', 'بَ'), document.fonts.load('800 100px "Baloo 2"', 'A1')]).catch(() => {});
  if (s !== sesi) return;
  siapkan([...soal, ...PUJIAN]);
  tampil('main', `
    <button class="bulat jeda" aria-label="Berhenti sebentar">Ⅱ</button>
    <button class="tanya" aria-label="Dengarkan lagi" hidden><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 18h8l12-10v32L16 30H8z" fill="currentColor"/><path d="M34 16q6 8 0 16M39 11q10 13 0 26" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg><span></span></button>
    <div class="posisi" aria-label="Posisi" ${mini ? 'hidden' : ''}></div>
    <div class="maju" aria-label="Kemajuan">${soal.map(() => '<i></i>').join('')}</div>
    <div class="kabar" aria-live="polite"></div>
    <div class="hitung"></div><div class="tangan" hidden aria-hidden="true"><i></i><svg viewBox="0 0 78 88"><path d="M26 44V14a8 8 0 0 1 16 0v22a7 7 0 0 1 13 3 7 7 0 0 1 12 4v15c0 14-9 22-22 22-10 0-16-5-21-13L11 50a7 7 0 0 1 11-9z" fill="#fff" stroke="#17233f" stroke-width="4" stroke-linejoin="round"/></svg></div>`);
  let belajarMain = !data.tahu[jenis]; game.pemula = belajarMain; game.tahan = false;
  // Petunjuk tangan: saat pertama kali memainkan game ini, atau setelah dua kali keliru pada soal yang sama.
  const tangan = $('.tangan'); let sejak = 0;
  (function tunjukkan() {
    if (s !== sesi || layar !== 'main') return;
    const m = game.mini, p = belajarMain || (m?.keliru ?? 0) >= 2 ? game.sasaran() : null; sejak = p ? sejak || performance.now() : 0;
    tangan.hidden = !p || performance.now() - sejak < 700; if (p) tangan.style.transform = `translate(${p[0]}px, ${p[1]}px)`;
    requestAnimationFrame(tunjukkan);
  })();
  ui.classList.toggle('balon', balon); ui.classList.toggle('kereta', kereta);
  $('.jeda').addEventListener('click', () => jeda(t, i, jenis));
  const tanya = $('.tanya'), kabar = $('.kabar'), posisi = $('.posisi');
  const ucap = (o) => ulangiSoal && ucapkan(ulangiSoal, o);
  tanya.addEventListener('click', () => ucap());
  const cekPosisi = setInterval(() => { if (s !== sesi || layar !== 'main') return clearInterval(cekPosisi); const p = String(game.posisi); if (posisi.textContent !== p) posisi.textContent = p; }, 250);
  let kabarHabis, dinilai = false;

  const acara = {
    soal(x) {
      ulangiSoal = x; dinilai = false; tanya.hidden = false; tanya.classList.remove('denyut'); void tanya.offsetWidth; tanya.classList.add('denyut');
      tanya.querySelector('span').textContent = x.gambar ?? '';
      tanya.querySelector('span').className = t === 'angka' && +x.id > 5 ? 'lima' : '';
      ucap({ kali: x.arab ? 2 : 1 });
    },
    ulang: () => ucap(),
    suku: (x) => { efek.klik(); kabar.className = 'kabar'; ucapkan(x); },
    berangkat: () => efek.peluit(),
    jawab(ok, x, dipilih) {
      // Soal yang jawabannya ditunjuk tangan tidak masuk laporan.
      if (!dinilai) { dinilai = true; if (!belajarMain) catat(data, t, x, ok, dipilih); }
      if (ok && belajarMain) { belajarMain = game.pemula = false; data.tahu[jenis] = true; }
      const puji = PUJIAN[Math.floor(Math.random() * PUJIAN.length)];
      if (ok) { lemah[x.id] = Math.max(0, (lemah[x.id] || 0) - 1); $('.maju i:not(.ya)')?.classList.add('ya'); efek.benar(); if (balon) efek.letus(); }
      else { lemah[x.id] = (lemah[x.id] || 0) + 2; efek.salah(); }
      simpan();
      const tunjuk = ok || !mini ? x : dipilih; // balon dan kereta: sebutkan yang disentuh yang keliru, lalu coba lagi
      kabar.className = `kabar ${ok ? 'ok' : 'coba'}`;
      kabar.innerHTML = `<strong>${label(tunjuk)}</strong><span>${ok ? puji.teks : mini ? 'Coba lagi, ya' : 'Yang ini, ya'}<small>${kereta ? '' : balon && !ok && x.ucapJawab ? '' : tunjuk.nama}</small></span>`;
      clearTimeout(kabarHabis); kabarHabis = setTimeout(() => (kabar.className = 'kabar'), kereta && ok ? 2900 : ok ? 1500 : 2300);
      game.tahan = ok; // soal berikutnya menunggu sampai huruf dan pujian selesai diucapkan
      setTimeout(async () => {
        if (s === sesi && layar === 'main' && !game.jeda) {
          if (ok) await rangkai([...(kereta ? x.suku.map(suku) : []), x.audioJawab ? { audio: x.audioJawab } : x, puji], 120);
          else if (kereta) await rangkai([dipilih, x], 350); else await ucapkan(x, { jawab: !balon });
        }
        if (ok && s === sesi) game.tahan = false;
      }, ok ? 420 : balon ? 650 : 300);
    },
    selesai: (h) => { if (s === sesi) hasil(t, i, h, jenis); },
  };
  mini ? game.mulaiMini(jenis, soal, l, acara) : game.mulai(soal, l, acara);

  const h = $('.hitung');
  kalimat('mulai');
  for (const x of ['3', '2', '1', 'Ayo!']) {
    h.textContent = x; h.classList.remove('muncul'); void h.offsetWidth; h.classList.add('muncul'); x === 'Ayo!' ? efek.mulai() : efek.hitung();
    if (x === 'Ayo!') game.jalan();
    await new Promise((r) => setTimeout(r, 750));
    while (game.jeda && s === sesi) await new Promise((r) => setTimeout(r, 100));
    if (s !== sesi) return;
  }
  h.remove();
}

function jeda(t, i, jenis) {
  if (layar !== 'main' || game.jeda) return;
  game.jeda = true; diam();
  const d = document.createElement('div'); d.className = 'tirai';
  d.innerHTML = tombolMusik() + '<div class="panel"><h2>Istirahat dulu</h2><button class="utama lanjut">Lanjut main</button><button class="kedua ulang">Ulang dari awal</button><button class="kedua rumah">Kembali ke kelas</button></div>';
  ui.append(d); d.querySelector('.lanjut').focus(); pasangMusik();
  klik('.lanjut', () => { d.remove(); game.jeda = false; });
  klik('.ulang', () => { game.keMenu(); bermain(t, i, jenis); });
  klik('.rumah', sekolah);
}

function hasil(t, i, { salah, posisi }, jenis) {
  const n = salah === 0 ? 3 : salah <= 3 ? 2 : 1, dapat = 5 + n * 5, T = TOPIK[t];
  const b = (data.bintang[t] ??= []); b[i] = Math.max(b[i] || 0, n); data.koin += dapat; simpan();
  diam(); efek.menang(); setTimeout(() => layar === 'hasil' && kalimat('hebat'), 1000);
  const lanjut = i + 1 < T.level.length;
  tampil('hasil', `${koin()}<section class="panel" style="--w:${T.warna}">
    <h2>Alhamdulillah${data.nama ? `, ${aman(namaAnak(data))}` : ''}!</h2><div class="bintang besar">${bintang(n)}</div>
    <p>${posisi ? `Juara ${posisi} &nbsp;·&nbsp; ` : ''}+${dapat} koin</p>
    <button class="utama">${lanjut ? 'Level berikutnya' : 'Pilih level'}</button>
    <div class="baris"><button class="kedua lagi">Main lagi</button><button class="kedua rumah">Kelas</button></div></section>`);
  klik('.utama', () => { sesi++; game.keMenu(); lanjut ? kenalan(t, i + 1) : pilihLevel(t); });
  klik('.lagi', () => { game.keMenu(); bermain(t, i, jenis); });
  klik('.rumah', sekolah);
}

// Kendali: sentuh kiri / tengah / kanan layar, atau tombol panah.
const sentuh = (e) => { if (layar === 'main') game.pindah(Math.floor(Math.min(0.999, e.clientX / innerWidth) * 3) - 1); };
const kanvas = document.getElementById('kanvas');
kanvas.addEventListener('pointerdown', (e) => { bangunkan(); kanvas.setPointerCapture(e.pointerId); sentuh(e); if (layar === 'main') game.ketuk(e.clientX, e.clientY); });
kanvas.addEventListener('pointermove', (e) => { if (e.buttons) sentuh(e); });
addEventListener('keydown', (e) => {
  if (layar !== 'main') return;
  if (e.key === 'Escape') $('.jeda').click();
  if (game.jeda || e.repeat) return;
  if (e.key === 'ArrowLeft' || e.key === 'a') game.geser(-1);
  if (e.key === 'ArrowRight' || e.key === 'd') game.geser(1);
  if (e.key === ' ') { e.preventDefault(); ulangiSoal && ucapkan(ulangiSoal); }
});
document.addEventListener('visibilitychange', () => { aturMusik(data.musik && !hening && !document.hidden); if (document.hidden && layar === 'main') $('.jeda')?.click(); });

// Tombol kembali HP: jeda saat bermain, mundur satu layar di menu, dan keluar hanya dari beranda.
addEventListener('popstate', () => {
  const tirai = $('.tirai');
  if (tirai) { const t = tirai.querySelector('.tutup, .batal'); if (t) t.click(); else jagaKembali(); }
  else if (layar === 'main') { $('.jeda').click(); jagaKembali(); }
  else if (layar === 'dunia') { const t = $('.lembar-kota .tutup'); (t ?? $('.henti')).click(); jagaKembali(); }
  else if (layar !== 'beranda') ($('.kembali') ?? $('.tutup-laporan') ?? $('.rumah'))?.click();
});

// Beranda tidak digambar ulang di sini: kabar dari browser bisa datang tepat saat anak mengetuk tombol.
siapkanAplikasi(() => { if (layar !== 'beranda') return; const t = $('.pasang'); if (t) t.hidden = !bisaPasang(); if (adaVersiBaru() && !$('.tirai')) beranda(); });
location.hash === '#sekolah' ? sekolah(false) : beranda();
if (import.meta.env.DEV) window.__uji = { game, get data() { return data; } };
