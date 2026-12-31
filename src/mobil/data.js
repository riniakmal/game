// Daftar mobil. pelat/stiker: [x, y] di tampak depan/belakang; letaknya dicari sendiri di permukaan badan.
const swing = { pintu_dki: ['y', -1.15], pintu_bki: ['y', -1.1], pintu_dka: ['y', 1.15], pintu_bka: ['y', 1.1], kap: ['x', 0.95], bagasi: ['x', -1.25] };
export const MOBIL = [
  { id: 'mpv', nama: 'Mobil Keluarga', suara: 'mobil-keluarga', cat: '#dfe3e6', laju: 27, tarik: 7, nomor: 'B 1234 KEL', pd: [0, 0.55], pb: [0, 0.98], mesin: [0, 0.03, 0.02], belakang: 0.86, panel: [0, 0.03, -0.1, 0, -0.02, -0.1], krom: true, kursi: 7 },
  { id: 'super', nama: 'Mobil Sport', suara: 'mobil-sport', cat: '#ff8a00', laju: 48, tarik: 14, nomor: 'B 1 CPT', pd: [0, 0.38], pb: [0, 0.62], mata: [0, 0.99, -0.3], belakang: null, gerak: { pintu_dki: ['x', -1.1], pintu_dka: ['x', -1.1], kap: ['x', -0.7], bagasi: ['x', 0.75] }, engsel: { kap: [0, 0.25, -2.4], bagasi: [0, 0.45, 2.1] } },
  { id: 'angkot', nama: 'Angkot', suara: 'angkot', cat: '#1f9d55', laju: 20, tarik: 5, nomor: 'D 1945 AN', kuning: true, pd: [0, 0.5], pb: [0, 1.02], belakang: 0.75, gerak: { pintu_bki: ['geser', -0.1, 0.98] }, stiker: [['ANGKOT', 0, 1.69, 'depan', 0.8, 0.16, '#ffffff', '#c0261c']], klakson: 'tetet' },
  { id: 'suv', nama: 'Mobil Petualang', suara: 'mobil-petualang', cat: '#9c1f1f', laju: 30, tarik: 8, nomor: 'B 88 ALM', pd: [0, 0.55], pb: [0, 0.82], mesin: [0, -0.04, 0.05], belakang: 0.82, panel: [0, 0.03, -0.1, 0, -0.02, -0.1] },
  { id: 'kota', nama: 'Mobil Kota', suara: 'mobil-kota', cat: '#f4c20d', laju: 27, tarik: 7.5, nomor: 'D 25 KTA', pd: [0, 0.44], pb: [0, 0.78], mesin: [0, -0.1, 0.12], belakang: 0.85 },
  { id: 'jip', nama: 'Mobil Jip', suara: 'mobil-jip', cat: '#4d6b3c', laju: 25, tarik: 7, nomor: 'F 4 JIP', pd: [0.385, 0.53], pb: [0.53, 0.515], belakang: 1.05, gerak: { bagasi: ['samping', 1.5] } },
  { id: 'pikap', nama: 'Mobil Pikap', suara: 'mobil-pikap', cat: '#2463c9', laju: 27, tarik: 7, nomor: 'B 9 BAK', pd: [0, 0.52], pb: [-0.345, 0.785], belakang: null, gerak: { bagasi: ['x', 1.5] }, engsel: { bagasi: [0, 0.6, 2.5] } },
  { id: 'truk', nama: 'Truk', suara: 'truk', cat: '#e6e2d8', laju: 21, tarik: 4.5, nomor: 'B 777 TRK', kuning: true, pd: [0, 0.5], pb: [0.21, 0.6], belakang: null, gerak: { bagasi_ki: ['y', -1.9], bagasi_ka: ['y', 1.9] }, stiker: [['HATI-HATI', 1.1, 1.5, 'kiri', 2.7, 0.55, '#1c4fa0', null, 1], ['HATI-HATI', 1.1, 1.5, 'kanan', 2.7, 0.55, '#1c4fa0', null, 1]], klakson: 'besar' },
  { id: 'sedan', nama: 'Mobil Sedan', suara: 'mobil-sedan', cat: '#8f1010', laju: 30, tarik: 8, nomor: 'L 86 SDN', pd: [-0.355, 0.45], pb: [0, 0.68], belakang: 0.8 },
  { id: 'bus', nama: 'Bus Telolet', suara: 'bus', cat: '#1e6fd9', laju: 23, tarik: 4, nomor: 'B 7001 BUS', kuning: true, pd: [0, 0.6], pb: [0, 0.95], mata: [0.6, 1.9, -4.08], setirBaru: [0.6, 1.47, -4.6, 0.225, -0.95], panel: [0, 0.02, -0.15, null], belakang: -1.2, mataBelakang: [-0.05, 2.55, 0.5], gerak: { pintu_dki: ['geser', -0.12, 0.85] }, stiker: [['PARIWISATA', 0.6, 1.55, 'kiri', 3.6, 0.55, '#ffffff', null], ['PARIWISATA', 0.6, 1.55, 'kanan', 3.6, 0.55, '#ffffff', null]], klakson: 'telolet' },
].map((m) => ({ ...m, gerak: { ...swing, ...m.gerak } }));
export const CAT = ['#dfe3e6', '#15171b', '#c3161c', '#ff8a00', '#f4c20d', '#1f9d55', '#1e6fd9', '#ff7fb0'];
/** Bagian yang bisa disentuh: nama yang tampil, berkas suaranya, dan apa yang terjadi. */
export const BAGIAN = {
  pintu: ['Pintu', 'pintu'], kap: ['Kap mesin', 'kap-mesin'], bagasi: ['Bagasi', 'bagasi'], roda: ['Roda', 'roda'], setir: ['Setir', 'setir'], lampu: ['Lampu', 'lampu'],
  jok: ['Kursi', 'kursi'], kaca: ['Kaca', 'kaca'], dasbor: ['Dasbor', 'dasbor'], mesin: ['Mesin', 'mesin'], klakson: ['Klakson', 'klakson'], pelat: ['Pelat nomor', 'pelat-nomor'], badan: ['Badan mobil', 'badan-mobil'],
};
