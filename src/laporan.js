import { aman, namaAnak } from './nama.js';
import { TOPIK } from './materi.js';

const HARI_SIMPAN = 60, JEJAK = 5;
const kunciHari = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hariIni = (data) => ((data.hari ??= {})[kunciHari()] ??= { soal: 0, benar: 0, detik: 0 });

/** Catat jawaban PERTAMA tiap soal. Percobaan ulang tidak dihitung, supaya tebakan tidak tampak sebagai penguasaan. */
export function catat(data, topik, item, benar, dipilih) {
  const c = ((data.catatan ??= {})[topik] ??= {})[item.id] ??= { j: '' };
  c.j = (c.j + (benar ? '1' : '0')).slice(-JEJAK);
  const h = hariIni(data); h.soal++; if (benar) h.benar++;
  if (!benar && dipilih && !item.suku && !item.ucapJawab) { const t = ((data.tertukar ??= {})[topik] ??= {}), k = [item.id, dipilih.id].sort().join('|'); t[k] = (t[k] || 0) + 1; }
  const lama = Object.keys(data.hari).sort(); while (lama.length > HARI_SIMPAN) delete data.hari[lama.shift()];
}
export const catatWaktu = (data, detik) => { hariIni(data).detik += detik; };

/** kuasai: 3 jawaban terakhir benar. latih: jawaban terakhir salah, atau 2+ salah dari 5 terakhir. */
export function status(c) {
  if (!c?.j) return 'belum';
  if (c.j.length >= 3 && c.j.endsWith('111')) return 'kuasai';
  return c.j.endsWith('0') || [...c.j].filter((x) => x === '0').length >= 2 ? 'latih' : 'belajar';
}
const STATUS = { kuasai: ['✓', 'Dikuasai'], belajar: ['…', 'Sedang belajar'], latih: ['!', 'Perlu latihan'], belum: ['', 'Belum dicoba'] };

function kelompok() {
  const hasil = [];
  for (const [t, T] of Object.entries(TOPIK)) {
    const per = new Map();
    T.level.forEach((l, i) => {
      if (l.campur) return;
      const nama = t === 'hijaiyah' ? `Hijaiyah ${['fathah (a)', 'kasrah (i)', 'dhammah (u)'][l.bagian]}` : t === 'baca' ? ['Suku kata', 'Kata'][l.bagian] : l.baru[0].ucapJawab ? 'Penjumlahan' : t === 'angka' ? 'Angka 1–10' : T.nama;
      const m = per.get(nama) ?? per.set(nama, new Map()).get(nama);
      l.baru.forEach((x) => m.has(x.id) || m.set(x.id, { x, level: i }));
    });
    per.forEach((m, nama) => hasil.push({ t, nama, warna: T.warna, isi: [...m.values()] }));
  }
  return hasil;
}

export function ringkas(data) {
  const grup = kelompok().map((g) => {
    const isi = g.isi.map((q) => ({ ...q, s: status(data.catatan?.[g.t]?.[q.x.id]) })), n = (s) => isi.filter((q) => q.s === s).length;
    return { ...g, isi, kuasai: n('kuasai'), latih: n('latih'), belajar: n('belajar'), dicoba: isi.length - n('belum') };
  });
  const hari = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() - 6 + i); return { d, soal: 0, benar: 0, detik: 0, ...data.hari?.[kunciHari(d)] }; });
  const jml = (k) => hari.reduce((a, h) => a + h[k], 0);
  // Saran: level dengan huruf "perlu latihan" terbanyak; kalau tidak ada, lanjutkan yang belum selesai.
  let saran = null;
  for (const g of grup) for (const i of new Set(g.isi.map((q) => q.level))) {
    const q = g.isi.filter((y) => y.level === i && y.s === 'latih'); if (q.length > (saran?.q.length ?? 0)) saran = { t: g.t, i, nama: g.nama, q, jenis: 'latih' };
  }
  if (!saran) for (const g of grup) { const q = g.isi.filter((y) => y.s === 'belajar'); if (q.length) { saran = { t: g.t, i: q[0].level, nama: g.nama, q: q.filter((y) => y.level === q[0].level), jenis: 'belajar' }; break; } }
  const cari = Object.fromEntries(Object.entries(TOPIK).map(([t, T]) => [t, new Map(T.level.flatMap((l) => l.baru.map((x) => [x.id, x])))]));
  const tertukar = Object.entries(data.tertukar ?? {}).flatMap(([t, o]) => Object.entries(o).map(([k, n]) => { const [a, b] = k.split('|').map((id) => cari[t]?.get(id)); return { a, b, n }; })).filter((q) => q.a && q.b && q.n >= 2).sort((p, q) => q.n - p.n).slice(0, 4);
  return { grup, hari, soal: jml('soal'), benar: jml('benar'), menit: Math.round(jml('detik') / 60), aktif: hari.filter((h) => h.soal).length, saran, tertukar };
}

const lbl = (x) => `<span${x.arab ? ' class="arab" lang="ar" dir="rtl"' : ''}>${x.ucapJawab ? x.nama.split(' = ')[0] : x.label}</span>`;
const nm = (x) => (x.arab ? `${lbl(x)} (${x.nama})` : lbl(x));
const tgl = (d, o) => d.toLocaleDateString('id-ID', o);

export function htmlLaporan(data) {
  const r = ringkas(data), maks = Math.max(1, ...r.hari.map((h) => h.soal)), puncak = r.hari.findIndex((h) => h.soal === maks);
  const ada = r.grup.some((g) => g.dicoba), persen = r.soal ? Math.round((r.benar / r.soal) * 100) : 0;
  const ket = (h) => `${tgl(h.d, { weekday: 'long', day: 'numeric', month: 'short' })}: ${h.soal} soal, ${h.benar} langsung benar, ${Math.round(h.detik / 60)} menit`;
  return `<main class="laporan"><header><button class="bulat tutup-laporan" aria-label="Kembali ke game">‹</button><h1>Laporan belajar${data.nama ? ` ${aman(namaAnak(data))}` : ''}</h1></header>
  ${!ada ? '<section><h2>Belum ada catatan</h2><p>Catatan mulai dihitung sejak anak bermain dengan versi ini. Ajak anak main satu level, lalu buka lagi halaman ini.</p></section>' : `
  <section class="saran"><h2>${!r.saran ? 'Semua yang dicoba sudah dikuasai' : r.saran.jenis === 'latih' ? 'Latih berikutnya' : 'Lanjutkan berikutnya'}</h2>
    ${r.saran ? `<p>${r.saran.nama}: ${r.saran.q.slice(0, 5).map((q) => nm(q.x)).join(', ')}</p><button class="utama latih" data-t="${r.saran.t}" data-i="${r.saran.i}">Buka level ini</button>` : '<p>Ajak anak mencoba level atau materi baru.</p>'}
  </section>
  <section><h2>7 hari terakhir</h2>
    <dl class="angka"><div><dt>Hari bermain</dt><dd>${r.aktif}<small> dari 7</small></dd></div><div><dt>Lama bermain</dt><dd>${r.menit}<small> menit</small></dd></div><div><dt>Langsung benar</dt><dd>${persen}%<small> dari ${r.soal}</small></dd></div></dl>
    <h3>Soal dijawab per hari</h3>
    <div class="grafik">${r.hari.map((h, i) => `<button class="kolom" data-ket="${ket(h)}" aria-label="${ket(h)}"><span class="nilai">${h.soal && (i === puncak || i === 6) ? h.soal : ''}</span><span class="batang" style="height:${(h.soal / maks) * 110}px"></span><span class="hari">${i === 6 ? 'Hari ini' : tgl(h.d, { weekday: 'short' })}</span></button>`).join('')}</div>
    <p class="ket" aria-live="polite">Sentuh batang untuk rinciannya.</p>
    <details><summary>Lihat sebagai tabel</summary><table><tr><th>Hari</th><th>Soal</th><th>Langsung benar</th><th>Menit</th></tr>${r.hari.map((h) => `<tr><td>${tgl(h.d, { weekday: 'short', day: 'numeric', month: 'short' })}</td><td>${h.soal}</td><td>${h.benar}</td><td>${Math.round(h.detik / 60)}</td></tr>`).join('')}</table></details>
  </section>
  ${r.tertukar.length ? `<section><h2>Sering tertukar</h2><ul class="tukar">${r.tertukar.map((q) => `<li><span>${nm(q.a)} dan ${nm(q.b)}</span><small>${q.n} kali</small></li>`).join('')}</ul></section>` : ''}
  <section><h2>Kemampuan per materi</h2>
    <p class="legenda">${Object.entries(STATUS).map(([k, [i, n]]) => `<span><i class="cip ${k}">${i || '&nbsp;'}</i>${n}</span>`).join('')}</p>
    ${r.grup.map((g) => `<details${g.latih ? ' open' : ''}><summary><b>${g.nama}</b><span>${g.dicoba ? `${g.kuasai} dari ${g.isi.length} dikuasai${g.latih ? `, ${g.latih} perlu latihan` : ''}` : 'Belum dicoba'}</span><span class="meter"><i style="width:${(g.kuasai / g.isi.length) * 100}%"></i></span></summary>
      <div class="cipan">${g.isi.map((q) => `<span class="cip ${q.s}" title="${STATUS[q.s][1]}">${lbl(q.x)}<em>${STATUS[q.s][0]}</em></span>`).join('')}</div></details>`).join('')}
    <p class="ket">Dikuasai berarti 3 jawaban terakhir langsung benar. Hanya percobaan pertama tiap soal yang dihitung.</p>
  </section>`}
  <section><h2>Data</h2><p>Catatan hanya tersimpan di browser perangkat ini dan tidak dikirim ke mana pun. Menghapus data browser ikut menghapus catatan.</p>
    <div class="baris">${ada ? '<button class="kedua bagikan">Bagikan ringkasan</button>' : ''}<button class="kedua hapus">Hapus semua progres</button></div><p class="ket pesan" aria-live="polite"></p></section></main>`;
}

export function teksLaporan(data) {
  const r = ringkas(data), polos = (x) => (x.arab ? `${x.label} (${x.nama})` : x.ucapJawab ? x.nama.split(' = ')[0] : x.label);
  return [`Laporan belajar ${data.nama ? `${namaAnak(data)} di ` : ''}Balap Pintar`, `7 hari terakhir: ${r.aktif} hari bermain, ${r.menit} menit, ${r.soal} soal, ${r.benar} langsung benar.`,
    ...r.grup.filter((g) => g.dicoba).map((g) => `• ${g.nama}: ${g.kuasai} dari ${g.isi.length} dikuasai${g.latih ? `. Perlu latihan: ${g.isi.filter((q) => q.s === 'latih').map((q) => polos(q.x)).join(', ')}` : ''}`)].join('\n');
}
