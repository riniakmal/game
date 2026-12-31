// Buku belajar Iqro: urutan materi mengikuti metode Iqro', tetapi isi halaman disusun sendiri (bukan salinan buku terbitan AMM).
// Menambah halaman cukup dengan menulis kata Arab berharakat; pemotongan huruf dan suaranya dicari otomatis oleh urai().
import AYAT from './ayat.json';

const ID = Object.fromEntries('ا:alif أ:alif إ:alif ئ:alif ب:ba ت:ta ث:tsa ج:jim ح:hah خ:kha د:dal ذ:dzal ر:ra ز:zay س:sin ش:shin ص:sad ض:dad ط:tah ظ:zah ع:ain غ:ghaiin ف:fa ق:qaf ك:kaf ل:lam م:mim ن:nun و:waw ه:Ha ي:ya'.split(' ').map((x) => x.split(':')));
const URUT = [...'أبتثجحخدذرزسشصضطظعغفقكلمنوهي'];
const A = '\u064E', I = '\u0650', U = '\u064F', SUKUN = '\u0652', ZWJ = '\u200D';
const PUTUS = new Set('اأإدذرزو'); // huruf yang tidak menyambung ke huruf sesudahnya
const FOLDER = { [A]: ['', 'panjang-a'], [I]: ['kasrah/', 'panjang-i'], [U]: ['dhammah/', 'panjang-u'] };
const PEMANJANG = { [A]: 'ا', [I]: 'ي', [U]: 'و' };

/** Kunci ayat.json ("97-1") -> satu ayat atau potongannya. "قَالَ" -> [{ label: 'قَا', audio }, { label: 'لَ', audio }]. Galat bila ada huruf yang belum punya suara. */
export function urai(kata) {
  // Tanwin direkam utuh satu kata: ُوـًا (buuban) dan مَـِيـًا (mabiiban).
  const u = kata.match(/^(.)\u064Fو\1\u064Bا$/u), m = kata.match(/^م\u064E(.)\u0650ي\1\u064Bا$/u);
  if (AYAT[kata]) return [{ label: AYAT[kata], tampil: AYAT[kata], ayat: true, audio: `audio/ayat/${kata}.mp3` }];
  const tulis = kata.replace(/([وي])(?=.\u064B)/u, `$1${SUKUN}`); // wau dan ya mati selalu bertanda sukun
  if (u || m) return [{ label: tulis, tampil: tulis, audio: `audio/hijaiyah/tanwin-${u ? 'u' : 'i'}/${ID[(u ?? m)[1]]}.mp3` }];
  const h = [...kata], hasil = [];
  for (let i = 0; i < h.length;) {
    const huruf = h[i], tanda = h[i + 1]; let label = huruf + tanda, audio; i += 2;
    if (!ID[huruf] || !FOLDER[tanda]) throw new Error(`Tidak bisa dibaca: ${kata}`);
    if (h[i] === PEMANJANG[tanda] && ![A, I, U, SUKUN].includes(h[i + 1])) { label += h[i++] + (tanda === A ? '' : SUKUN); audio = `audio/hijaiyah/${FOLDER[tanda][1]}/${ID[huruf]}.mp3`; }
    else if (h[i + 1] === SUKUN) { if (huruf + tanda !== 'ب' + A) throw new Error(`Belum ada suara: ${kata}`); audio = `audio/hijaiyah/sukun/${ID[h[i]]}.mp3`; label += h[i] + SUKUN; i += 2; }
    else audio = `audio/hijaiyah/${FOLDER[tanda][0]}${ID[huruf]}.wav`;
    hasil.push({ label, audio });
  }
  // Tiap huruf berada di kotaknya sendiri; garis penyambung (tatweel) melebarkannya supaya mudah disentuh jari anak.
  const ujung = (l) => [...l].filter((c) => ![A, I, U, SUKUN].includes(c)).at(-1);
  hasil.forEach((x, n) => { x.tampil = (n && !PUTUS.has(ujung(hasil[n - 1].label)) ? ZWJ : '') + x.label + (n < hasil.length - 1 && !PUTUS.has(ujung(x.label)) ? '\u0640' + ZWJ : ''); });
  return hasil;
}

// Pengacak berbenih: halaman selalu sama setiap kali dibuka, seperti buku.
const pengacak = (b) => () => { b = (b * 1664525 + 1013904223) >>> 0; return b / 4294967296; };
const HINDARI = ['كفر', 'لعن', 'كلب', 'قتل', 'زنأ', 'نجس', 'فسق', 'عهر', 'خمر', 'سرق', 'كذب', 'غضب', 'هلك', 'حسد', 'ضرر', 'بغض', 'ظلم', 'دبر', 'فرج', 'قذر']; // susunan yang bermakna buruk
const potong = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

/** Tiga huruf lepas; selalu memuat huruf baru di baris awal. */
function lepas(kenal, baru, jumlah, acak, tanda = () => A) {
  const hasil = [];
  for (let coba = 0; hasil.length < jumlah && coba < 500; coba++) {
    const g = [0, 1, 2].map(() => kenal[Math.floor(acak() * kenal.length)]); if (baru) g[Math.floor(acak() * 3)] = baru[Math.floor(acak() * baru.length)];
    const s = g.join(''); if (new Set(g).size < 2 || HINDARI.includes(s) || hasil.some((x) => x.s === s)) continue;
    hasil.push({ s, isi: g.map((x) => benahi(x, tanda())) });
  }
  return hasil.map((x) => x.isi);
}
const benahi = (x, t) => (x === 'أ' && t === I ? 'إ' : x) + t;

const jilid1 = [
  ...URUT.slice(1).flatMap((h, n) => {
    const kenal = URUT.slice(0, n + 2), acak = pengacak(n + 7), baru = n ? [h] : ['أ', 'ب'];
    const a = lepas(kenal, baru, n ? 6 : 4, acak), u = n > 1 ? lepas(kenal.slice(-8), null, 4, acak) : [];
    const hal = { judul: n ? 'Huruf baru' : 'Dua huruf pertama', baru: baru.map((x) => [x + A]), baris: potong([...a, ...u], 2) };
    return h === 'ز' ? [hal, { judul: 'Jangan tertukar', baris: ['دذ', 'رز', 'ذز', 'زذ'].map((x) => [...x].map((y) => [y + A])).concat([[['ذ' + A, 'ز' + A, 'ذ' + A], ['ز' + A, 'ذ' + A, 'ز' + A]]]) }] : [hal];
  }),
  ...potong(URUT, 14).map((x) => ({ judul: 'Ulangan', baris: potong(potong(x.map((h) => h + A), 3), 2) })),
];

// Kata Arab sungguhan, dipilih yang semua hurufnya sudah punya rekaman.
const kata = (s, n = 2) => potong(s.split(' ').map((k) => [k]), n);
const bentuk = (s) => [...s].map((h) => (PUTUS.has(h) ? [`${h}${A}`, `ب${A}${h}${A}`] : [`${h}${A}ب${A}`, `ب${A}${h}${A}ب${A}`, `ب${A}${h}${A}`]));
const sambung = (s, k) => ({ judul: 'Huruf disambung', baris: [...bentuk(s).flatMap((x) => ('سشصض'.includes(s[0]) ? [[x[0], x[2]], [x[1]]] : [x])).map((x) => x.map((y) => [y])), // huruf lebar: dua baris
     ...kata(k)] });
const pasangan = (h, t) => [...h].map((x) => { const y = benahi(x, t); return [[y], [y + PEMANJANG[t]], [y]]; });
const panjang = (h, t, k, judul) => ({ judul, baris: [...pasangan(h, t), ...kata(k)] });

const jilid2 = [
  sambung('بتث', 'كَتَبَ ثَبَتَ تَبَعَ'), sambung('جحخ', 'فَتَحَ خَرَجَ جَمَعَ'), sambung('سش', 'جَلَسَ شَكَرَ'), sambung('صض', 'نَصَرَ فَضَلَ'), sambung('طظعغ', 'طَلَعَ ظَهَرَ بَلَغَ'),
  sambung('فقكل', 'خَلَقَ فَعَلَ أَكَلَ'), sambung('منهي', 'ذَهَبَ مَنَعَ نَزَلَ'), sambung('دذرزو', 'وَجَدَ رَزَقَ أَخَذَ'),
  { judul: 'Baca kata', baris: kata('سَجَدَ رَكَعَ قَرَأَ صَدَقَ دَخَلَ وَعَدَ رَفَعَ غَفَرَ جَعَلَ عَبَدَ') },
  panjang('بتثن', A, 'تَابَ ثَابَ نَامَ بَاتَ', 'Dibaca panjang: aa'), panjang('جحخع', A, 'خَافَ عَادَ حَانَ جَالَ', 'Dibaca panjang: aa'),
  panjang('دذرز', A, 'زَادَ ذَاقَ دَامَ رَاحَ', 'Dibaca panjang: aa'), panjang('سشصض', A, 'سَارَ صَامَ شَاهَدَ ضَاقَ', 'Dibaca panjang: aa'),
  panjang('طظغف', A, 'طَابَ غَابَ فَازَ طَالَ', 'Dibaca panjang: aa'), panjang('قكلم', A, 'قَالَ كَانَ مَالَ قَامَ', 'Dibaca panjang: aa'),
  { judul: 'Panjang dan pendek', baris: kata('قَالَ نَزَلَ سَافَرَ كَتَبَ بَارَكَ جَلَسَ جَاهَدَ خَلَقَ صَابَرَ كَانَ') },
];
const tiga = (s) => [...s].map((h) => [[benahi(h, A)], [benahi(h, I)], [benahi(h, U)]]);
const satu = (s, t) => potong([...s].map((h) => [benahi(h, A), benahi(h, t)]), 2);
const jilid3 = [
  { judul: 'Garis di bawah: i', baris: satu('أبتثجحخدذر', I) }, { judul: 'Garis di bawah: i', baris: satu('زسشصضطظعغف', I) }, { judul: 'Garis di bawah: i', baris: satu('قكلمنوهي', I) },
  { judul: 'Baca kata', baris: kata('عَلِمَ سَمِعَ شَرِبَ فَرِحَ عَمِلَ رَحِمَ حَمِدَ لَبِسَ حَفِظَ فَهِمَ') },
  panjang('بتجد', I, 'دِينِ قِيلَ تِينِ سِيقَ', 'Dibaca panjang: ii'), panjang('رسفم', I, 'رَحِيمِ كَرِيمِ عَلِيمِ يَتِيمِ', 'Dibaca panjang: ii'), panjang('حقلن', I, 'جَمِيلِ كَبِيرِ حَكِيمِ سَمِيعِ', 'Dibaca panjang: ii'),
  { judul: 'Tanda di atas: u', baris: satu('أبتثجحخدذر', U) }, { judul: 'Tanda di atas: u', baris: satu('زسشصضطظعغف', U) }, { judul: 'Tanda di atas: u', baris: satu('قكلمنوهي', U) },
  { judul: 'Baca kata', baris: kata('خُلِقَ كُتِبَ رُزِقَ ذُكِرَ نُصِرَ كَرُمَ حَسُنَ جُمِعَ وُضِعَ رُفِعَ') },
  panjang('بتجد', U, 'نُورِ هُودِ طُورِ نُوحِ', 'Dibaca panjang: uu'), panjang('رسقم', U, 'يَقُولُ يَكُونُ يَصُومُ يَعُودُ', 'Dibaca panjang: uu'), panjang('حكلن', U, 'رَسُولُ غَفُورُ شَكُورُ صَبُورُ', 'Dibaca panjang: uu'),
  ...['أبتثجح', 'خدذرزس', 'شصضطظ', 'عغفقك', 'لمنوهي'].map((s) => ({ judul: 'Tiga bunyi: a i u', baris: tiga(s) })),
  { judul: 'Campuran', baris: kata('قَالَ قِيلَ يَقُولُ رَحِيمِ رَسُولُ سَمِعَ كِتَابِ نُورِ صِيَامِ قُلُوبِ') },
];

// Jilid 4 hanya memuat huruf yang potongan rekamannya sudah lolos pemeriksaan.
const mati = (s) => ({ judul: 'Huruf mati (sukun)', baris: potong([...s].map((h) => [`ب${A}${h}${SUKUN}`]), 2) });
const TANWIN = '\u064B', tanwinU = (h) => `${h}${U}و${h}${TANWIN}ا`, tanwinI = (h) => `م${A}${h}${I}ي${h}${TANWIN}ا`;
const tanwin = (s, f) => ({ judul: 'Tanwin: an', baris: potong([...s].map((h) => [f(h)]), 2) });
const jilid4 = [
  mati('بتجحدذرز'), mati('سشصضطعغف'), mati('قكلمنوهي'), { ...mati('بجدطق'), judul: 'Qalqalah: bunyinya memantul' },
  tanwin('بحخدرزسش', tanwinU), tanwin('صضطظعغم', tanwinU), tanwin('ئثجحخذزس', tanwinI), tanwin('شضطعقكنوه', tanwinI),
];

// Jilid 5 dan 6: potongan ayat dan surah pendek. Teks ayat dari Kemenag (ayat.json); jangan diubah dengan tangan.
const ayat = (judul, s) => ({ judul, baris: s.split(' ').map((k) => [[k]]) });
const surah = (nama, n, dari, sampai) => ({ judul: `${nama}, ayat ${dari}–${sampai}`, surah: true, baris: Array.from({ length: sampai - dari + 1 }, (_, i) => [[`${n}-${dari + i}`]]) });
const jilid5 = [
  ayat('Berhenti di tanda \u06DD', '97-2-4-5 106-2-4-4 106-3-3-4 101-2-1-2'),
  ayat('Alif lam dibaca jelas', '91-2-1-1 91-6-1-1 101-5-1-2 99-3-1-2'),
  ayat('Alif lam tidak dibaca', '91-1-1-1 91-3-1-1 91-4-1-1 91-5-1-1 97-4-3-3'),
  ayat('Tasydid: hurufnya dobel', '91-9-4-4 91-10-4-4 91-11-1-1 99-5-1-2 106-3-2-3'),
  ayat('Idgham: melebur', '99-7-1-2 99-8-1-2 91-7-1-3 106-4-4-5 105-5-2-3'),
  ayat('Iqlab: n menjadi m', '91-12-1-2 91-14-6-6'),
  surah('Quraisy', 106, 1, 4), surah('Al-Qadr', 97, 1, 5),
];
const jilid6 = [
  ayat('Ikhfa: n samar, berdengung', '97-1-1-2 101-6-2-3 106-4-3-4 97-4-7-9 101-5-4-4'),
  ayat('Izhar: n jelas', '101-8-2-3 106-4-6-7 101-11-1-2 99-7-4-5'),
  ayat('Dibaca lebih panjang', '91-5-1-1 97-1-1-2 101-10 97-2'),
  surah('Al-Fil', 105, 1, 5), surah('Asy-Syams', 91, 1, 5), surah('Asy-Syams', 91, 6, 10), surah('Asy-Syams', 91, 11, 15),
  surah('Az-Zalzalah', 99, 1, 4), surah('Az-Zalzalah', 99, 5, 8), surah('Al-Qari’ah', 101, 1, 5), surah('Al-Qari’ah', 101, 6, 11),
];

export const JILID = [
  { nama: 'Jilid 1', ket: 'Huruf lepas, bunyi a', hal: jilid1 }, { nama: 'Jilid 2', ket: 'Huruf sambung, aa panjang', hal: jilid2 }, { nama: 'Jilid 3', ket: 'Bunyi i dan u', hal: jilid3 },
  { nama: 'Jilid 4', ket: 'Huruf mati dan tanwin', hal: jilid4 }, { nama: 'Jilid 5', ket: 'Alif lam, idgham, iqlab', hal: jilid5 }, { nama: 'Jilid 6', ket: 'Ikhfa dan surah pendek', hal: jilid6 },
];
