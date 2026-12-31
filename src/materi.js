// Isi pelajaran. Menambah topik cukup di sini, tanpa menyentuh mesin balap.
// Item: { id, label, nama, audio, audioJawab?, ucap? (cadangan bila berkas audio gagal), gambar? }

const H = (id, huruf, nama) => ({ id, dasar: id, label: huruf + '\u064E', nama, audio: `audio/hijaiyah/${id}.wav`, arab: true });
const hijaiyah = [
  H('alif', 'أ', 'a'), H('ba', 'ب', 'ba'), H('ta', 'ت', 'ta'), H('tsa', 'ث', 'tsa'), H('jim', 'ج', 'ja'),
  H('hah', 'ح', 'ḥa'), H('kha', 'خ', 'kha'), H('dal', 'د', 'da'), H('dzal', 'ذ', 'dza'), H('ra', 'ر', 'ra'),
  H('zay', 'ز', 'za'), H('sin', 'س', 'sa'), H('shin', 'ش', 'sya'), H('sad', 'ص', 'ṣa'), H('dad', 'ض', 'ḍa'),
  H('tah', 'ط', 'ṭa'), H('zah', 'ظ', 'ẓa'), H('ain', 'ع', '‘a'), H('ghaiin', 'غ', 'gha'), H('fa', 'ف', 'fa'),
  H('qaf', 'ق', 'qa'), H('kaf', 'ك', 'ka'), H('lam', 'ل', 'la'), H('mim', 'م', 'ma'),
  H('nun', 'ن', 'na'), H('waw', 'و', 'wa'), H('Ha', 'ه', 'ha'), H('ya', 'ي', 'ya'),
];

const harakat = (folder, tanda, vokal) => hijaiyah.map((x) => ({
  ...x, id: `${x.id}-${vokal}`, label: (x.id === 'alif' && vokal === 'i' ? 'إ' : x.label[0]) + tanda,
  nama: x.nama.replace(/a$/, vokal), audio: `audio/hijaiyah/${folder}/${x.id}.wav`,
}));
const kasrah = harakat('kasrah', '\u0650', 'i'), dhammah = harakat('dhammah', '\u064F', 'u');

const kata = 'Apel🍎 Bola⚽ Ceri🍒 Domba🐑 Es-krim🍦 Flamingo🦩 Gajah🐘 Harimau🐅 Ikan🐟 Jeruk🍊 Kucing🐈 Lebah🐝 Mobil🚗 Nanas🍍 Orang-utan🦧 Pisang🍌 Quran📖 Roti🍞 Sapi🐄 Topi🧢 Ular🐍 Voli🏐 Wortel🥕 Xilofon🎶 Yoyo🪀 Zebra🦓';
const huruf = kata.split(' ').map((k) => {
  const [, w, gambar] = k.match(/^([A-Za-z-]+)(.+)$/);
  const nama = w.replace('-', ' ');
  return { id: w[0], label: w[0], nama, audio: `audio/huruf/${w[0]}.mp3`, ucap: `${w[0]}. ${nama}`, gambar };
});

const bilangan = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh'];
const angka = bilangan.slice(1).map((nama, i) => ({ id: String(i + 1), label: String(i + 1), nama, audio: `audio/angka/${i + 1}.mp3`, ucap: nama, gambar: '🍎'.repeat(i + 1) }));
const tambah = [[1, 1], [2, 1], [1, 3], [2, 2], [3, 2], [4, 1], [3, 3], [4, 2]].map(([a, b]) => ({
  id: `${a}+${b}`, label: String(a + b), nama: `${a} + ${b} = ${a + b}`,
  ucap: `${bilangan[a]} tambah ${bilangan[b]}`, ucapJawab: `${bilangan[a]} tambah ${bilangan[b]} sama dengan ${bilangan[a + b]}`,
  audio: `audio/tambah/${a}-${b}.mp3`, audioJawab: `audio/tambah/${a}-${b}-jawab.mp3`,
  gambar: '🍎'.repeat(a) + ' + ' + '🍎'.repeat(b),
}));

const bagi = (arr, ukuran) => { let i = 0; return ukuran.map((n) => arr.slice(i, (i += n))); };
const level = (kelompok, semua) => kelompok.map((baru) => ({ judul: `${baru[0].label} – ${baru.at(-1).label}`, baru, ulang: semua.slice(0, semua.indexOf(baru[0])) }));

const PER_LEVEL = [5, 5, 5, 5, 4, 4];
const bagian = (n, semua) => level(bagi(semua, PER_LEVEL), semua).map((l) => ({ ...l, bagian: n }));
// Campur: huruf sama, harakat berbeda (بَ بِ بُ), supaya anak benar-benar membaca harakatnya.
const campur = bagi(hijaiyah.map((_, i) => i), [4, 4, 4, 4, 4, 4, 4]).map((ix) => ({
  judul: `${hijaiyah[ix[0]].label[0]} – ${hijaiyah[ix.at(-1)].label[0]}`, bagian: 3, campur: true, ulang: [],
  baru: ix.flatMap((i) => [hijaiyah[i], kasrah[i], dhammah[i]]),
}));

// Membaca: suku kata terbuka tanpa e, karena e punya dua bunyi (pepet dan é) dan perlu pelajaran tersendiri.
export const suku = (s) => ({ id: s, label: s, nama: s, audio: `audio/suku/${s}.mp3`, suku1: true });
const VOKAL = [...'aiuo'];
const sukuLevel = ['bcd', 'ghj', 'klm', 'npr', 'stw', 'yfz'].map((k, i, semua) => {
  const buat = (h) => [...h].flatMap((c) => VOKAL.map((v) => suku(c + v))).filter((s) => s.id !== 'yi');
  return { judul: [...k].map((c) => c + 'a').join(' '), bagian: 0, baru: buat(k), ulang: buat(semua.slice(0, i).join('')) };
});
const kataLevel = [
  'bu-ku📘 su-su🥛 gi-gi🦷 gu-ru🧑‍🏫 ma-ta👁️ na-ga🐉', 'bo-la⚽ to-pi🧢 ro-ti🍞 ko-pi☕ fo-to📷 so-fa🛋️', 'sa-pi🐄 ku-da🐴 ru-sa🦌 la-bu🎃 pa-di🌾 na-si🍚',
  'sa-pu🧹 pa-lu🔨 da-si👔 pi-ta🎀 ka-do🎁 ba-tu🪨', 'ba-ju👕 bu-mi🌍 ma-du🍯 ra-tu👸 da-du🎲 ko-ta🏙️', 'bi-o-la🎻 gu-ri-ta🐙 bu-a-ya🐊 pi-a-no🎹 ki-mo-no👘',
].map((baris) => {
  const baru = baris.split(' ').map((x) => { const [, k, gambar] = x.match(/^([a-z-]+)(.+)$/), nama = k.replaceAll('-', ''); return { id: nama, label: nama, nama, suku: k.split('-'), gambar, audio: `audio/kata/${nama}.mp3` }; });
  return { judul: `${baru[0].gambar} ${baru[1].gambar} ${baru[2].gambar}`, bagian: 1, kereta: true, baru, ulang: [] };
});
/** Dua suku pengecoh. Paruh akhir: yang mirip (konsonan atau vokal sama). */
export function pilihanSuku(item, lv, sulit) {
  const semua = [...new Set([...lv.baru.flatMap((x) => x.suku), ...(sulit ? item.suku.flatMap((s) => s.length < 2 ? [] : VOKAL.map((v) => s[0] + v)) : [])])].filter((s) => !item.suku.includes(s));
  const dekat = (s) => item.suku.some((t) => t.length > 1 && t[0] === s[0]);
  return acak(semua).sort((a, b) => (dekat(b) - dekat(a)) * (sulit ? 1 : -1)).slice(0, 2);
}

export const TOPIK = {
  hijaiyah: { nama: 'Hijaiyah', ikon: 'بَ', warna: '#12a594', 
    bagian: [['بَ', 'a'], ['بِ', 'i'], ['بُ', 'u'], ['بَ بِ بُ', 'campur']],
    level: [...bagian(0, hijaiyah), ...bagian(1, kasrah), ...bagian(2, dhammah), ...campur],
  },
  huruf: { nama: 'Huruf A-Z', ikon: 'A', warna: '#f2643d', level: level(bagi(huruf, [5, 5, 5, 5, 6]), huruf) },
  baca: { nama: 'Membaca', ikon: 'ba', warna: '#cf3f86', bagian: [['ba bi bu', 'suku kata'], ['bu-ku', 'kata']], level: [...sukuLevel, ...kataLevel] },
  angka: {
    nama: 'Angka', ikon: '3', warna: '#6d5bd0',
    level: [...level(bagi(angka, [5, 5]), angka), { judul: '1 – 10', baru: angka, ulang: [] }, { judul: '2 + 1', baru: tambah, ulang: [] }],
  },
};

// Bentuk mirip dihindari di paruh awal balapan, lalu sengaja dimunculkan.
const MIRIP = ['ba ta tsa nun ya', 'jim hah kha', 'dal dzal', 'ra zay waw', 'sin shin', 'sad dad', 'tah zah', 'ain ghaiin', 'fa qaf', 'alif lam', 'kaf lam', 'M N W', 'O Q C G', 'E F', 'B P R', 'V U Y', 'I L J', '6 9'].map((s) => s.split(' '));
const mirip = (a, b) => MIRIP.some((g) => g.includes(a.dasar ?? a.id) && g.includes(b.dasar ?? b.id));

export const acak = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function pilihan(item, lv, sulit, n = 3) {
  const calon = acak([...lv.baru, ...lv.ulang]).filter((x) => x.label !== item.label);
  calon.sort((a, b) => (mirip(a, item) - mirip(b, item)) * (sulit ? -1 : 1));
  if (lv.campur) calon.sort((a, b) => (b.dasar === item.dasar) - (a.dasar === item.dasar));
  const hasil = [item];
  for (const c of calon) if (hasil.length < n && !hasil.some((h) => h.label === c.label)) hasil.push(c);
  return acak(hasil);
}

/** 8 soal: semua materi baru dulu, sisanya huruf yang paling sering salah. */
export function buatSoal(lv, lemah = {}, jumlah = 8) {
  const baru = acak(lv.baru).slice(0, jumlah);
  const lain = acak([...lv.ulang, ...lv.baru]).sort((a, b) => (lemah[b.id] || 0) - (lemah[a.id] || 0));
  const soal = [...baru];
  for (const x of lain) if (soal.length < jumlah && !(soal.at(-1) === x)) soal.push(x);
  return soal;
}
