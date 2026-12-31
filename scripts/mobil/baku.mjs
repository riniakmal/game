import { baca, kotak, petakan } from './lib.mjs';
/** Putar & skala ke ruang baku memakai rujukan depan/belakang. */
export async function bakukan(k) {
  const { bagian, doc } = await baca(k.berkas); let d = bagian.filter((q) => !k.buang?.test(q.nama));
  const de = kotak(d.filter((q) => k.depan.test(q.nama))).t, be = kotak(d.filter((q) => k.belakang.test(q.nama))).t, s = Math.atan2(-(de[0]-be[0]), -(de[2]-be[2])), c = Math.cos(-s), n = Math.sin(-s);
  const r = ([x, y, z]) => [c*x+n*z, y, -n*x+c*z]; petakan(d, r, r);
  const o = kotak(d), sk = k.panjang / o.u[2], rd = kotak(d.filter((q) => (k.roda ?? /wheel|ban|tire/i).test(q.nama))); const t = [k.tengah === 'semua' ? o.t[0] : rd.t[0], rd.a[1], rd.t[2]];
  petakan(d, ([x, y, z]) => [(x-t[0])*sk, (y-t[1])*sk, (z-t[2])*sk]); return { d, doc };
}
