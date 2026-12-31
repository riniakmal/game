// Alat bantu: baca GLB jadi daftar potongan segitiga dalam ruang baku (meter, y atas, maju = -z, roda di y=0, tengah x=0).
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
export const io = async () => { await MeshoptEncoder.ready; await MeshoptDecoder.ready; return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }); };
const kali = (m, x, y, z, w) => [m[0]*x+m[4]*y+m[8]*z+m[12]*w, m[1]*x+m[5]*y+m[9]*z+m[13]*w, m[2]*x+m[6]*y+m[10]*z+m[14]*w];
export async function baca(f) {
  const doc = await (await io()).read(f), hasil = [];
  for (const n of doc.getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue; const M = n.getWorldMatrix(), det = M[0]*(M[5]*M[10]-M[6]*M[9])-M[4]*(M[1]*M[10]-M[2]*M[9])+M[8]*(M[1]*M[6]-M[2]*M[5]);
    let nama = n.getName(); for (let p = n.getParentNode(); p; p = p.getParentNode()) if (!/^(Object_|Sketchfab|RootNode|3DSMesh|.*\.(fbx|3ds))/.test(p.getName())) nama = p.getName() + '/' + nama;
    // normal: invers-transpos lewat kofaktor
    const c = [M[5]*M[10]-M[6]*M[9], M[6]*M[8]-M[4]*M[10], M[4]*M[9]-M[5]*M[8], M[2]*M[9]-M[1]*M[10], M[0]*M[10]-M[2]*M[8], M[1]*M[8]-M[0]*M[9], M[1]*M[6]-M[2]*M[5], M[2]*M[4]-M[0]*M[6], M[0]*M[5]-M[1]*M[4]].map((v) => v * Math.sign(det));
    for (const p of m.listPrimitives()) { if (p.getMode() !== 4) continue; const P = p.getAttribute('POSITION').getArray(), N = p.getAttribute('NORMAL')?.getArray(), uv = p.getAttribute('TEXCOORD_0')?.getArray(), I = p.getIndices()?.getArray() ?? Uint32Array.from({ length: P.length / 3 }, (_, i) => i), nv = P.length / 3, pos = new Float32Array(nv*3), nor = new Float32Array(nv*3);
      for (let i = 0; i < nv; i++) { pos.set(kali(M, P[i*3], P[i*3+1], P[i*3+2], 1), i*3); if (N) { const [x,y,z] = [N[i*3],N[i*3+1],N[i*3+2]]; const v = [c[0]*x+c[3]*y+c[6]*z, c[1]*x+c[4]*y+c[7]*z, c[2]*x+c[5]*y+c[8]*z]; const l = Math.hypot(...v) || 1; nor.set(v.map((q) => q/l), i*3); } }
      const idx = Uint32Array.from(I); if (det < 0) for (let i = 0; i < idx.length; i += 3) [idx[i+1], idx[i+2]] = [idx[i+2], idx[i+1]];
      hasil.push({ nama, bahan: p.getMaterial(), pos, nor, uv: uv ? Float32Array.from(uv) : new Float32Array(nv*2), idx, tanpaNormal: !N }); } }
  return { doc, bagian: hasil };
}
export const kotak = (daftar) => { const a = [1e9,1e9,1e9], b = [-1e9,-1e9,-1e9]; for (const q of daftar) for (const i of q.idx) for (let k = 0; k < 3; k++) { const v = q.pos[i*3+k]; if (v < a[k]) a[k] = v; if (v > b[k]) b[k] = v; } return { a, b, t: a.map((v, k) => (v+b[k])/2), u: a.map((v, k) => b[k]-v) }; };
/** f(p,normal?) memetakan titik; normal ikut lewat matriks putar r (3x3 baris) bila diberi. */
export const petakan = (daftar, f, r) => { for (const q of daftar) for (let i = 0; i < q.pos.length; i += 3) { q.pos.set(f([q.pos[i], q.pos[i+1], q.pos[i+2]]), i); if (r) { const n = [q.nor[i], q.nor[i+1], q.nor[i+2]]; q.nor.set(r(n), i); } } };
export const balikSegitiga = (q) => { for (let i = 0; i < q.idx.length; i += 3) [q.idx[i+1], q.idx[i+2]] = [q.idx[i+2], q.idx[i+1]]; };
/** Pisahkan jadi pulau-pulau yang tersambung (menurut posisi titik). */
export function pulau(q, tol = 1e-3) {
  const id = new Map(), v = new Uint32Array(q.pos.length/3); for (let i = 0; i < v.length; i++) { const k = `${Math.round(q.pos[i*3]/tol)},${Math.round(q.pos[i*3+1]/tol)},${Math.round(q.pos[i*3+2]/tol)}`; if (!id.has(k)) id.set(k, id.size); v[i] = id.get(k); }
  const p = Uint32Array.from({ length: id.size }, (_, i) => i), cari = (x) => { while (p[x] !== x) x = p[x] = p[p[x]]; return x; };
  for (let i = 0; i < q.idx.length; i += 3) { const a = cari(v[q.idx[i]]); p[cari(v[q.idx[i+1]])] = a; p[cari(v[q.idx[i+2]])] = cari(a); }
  const g = new Map(); for (let i = 0; i < q.idx.length; i += 3) { const a = cari(v[q.idx[i]]); if (!g.has(a)) g.set(a, []); g.get(a).push(q.idx[i], q.idx[i+1], q.idx[i+2]); }
  return [...g.values()].map((idx) => { // titik sendiri per pulau, supaya aman digeser terpisah
    const baru = new Map(), pos = [], nor = [], uv = [], i2 = idx.map((i) => { if (!baru.has(i)) { baru.set(i, baru.size); pos.push(q.pos[i*3], q.pos[i*3+1], q.pos[i*3+2]); nor.push(q.nor[i*3], q.nor[i*3+1], q.nor[i*3+2]); uv.push(q.uv[i*2], q.uv[i*2+1]); } return baru.get(i); });
    return { ...q, pos: Float32Array.from(pos), nor: Float32Array.from(nor), uv: Float32Array.from(uv), idx: Uint32Array.from(i2) }; });
}
/** Potong segitiga dengan bidang n·p = c. Kembalikan [depan (n·p > c), belakang]. */
export function belah(q, n, c) {
  const mk = () => ({ pos: [], nor: [], uv: [], idx: [] }), A = mk(), B = mk(), V = (i) => ({ p: [...q.pos.subarray(i*3, i*3+3)], n: [...q.nor.subarray(i*3, i*3+3)], u: [...q.uv.subarray(i*2, i*2+2)] }), L = (a, b, t) => ({ p: a.p.map((v, k) => v+(b.p[k]-v)*t), n: a.n.map((v, k) => v+(b.n[k]-v)*t), u: a.u.map((v, k) => v+(b.u[k]-v)*t) });
  const isi = (T, poli) => { if (poli.length < 3) return; const o = T.pos.length / 3; for (const v of poli) { T.pos.push(...v.p); T.nor.push(...v.n); T.uv.push(...v.u); } for (let i = 1; i < poli.length-1; i++) T.idx.push(o, o+i, o+i+1); };
  for (let i = 0; i < q.idx.length; i += 3) { const v = [0,1,2].map((k) => V(q.idx[i+k])), d = v.map((x) => x.p[0]*n[0]+x.p[1]*n[1]+x.p[2]*n[2]-c), a = [], b = [];
    for (let k = 0; k < 3; k++) { const m = (k+1)%3; if (d[k] >= 0) a.push(v[k]); if (d[k] <= 0) b.push(v[k]); if (d[k]*d[m] < 0) { const t = L(v[k], v[m], d[k]/(d[k]-d[m])); a.push(t); b.push(t); } }
    if (d.every((x) => x >= 0)) isi(A, a); else if (d.every((x) => x <= 0)) isi(B, b); else { isi(A, a); isi(B, b); } }
  const jadi = (T) => ({ ...q, pos: Float32Array.from(T.pos), nor: Float32Array.from(T.nor), uv: Float32Array.from(T.uv), idx: Uint32Array.from(T.idx) }); return [jadi(A), jadi(B)];
}
/** Bagian di dalam semua bidang [n,c] dan sisanya. */
export function gunting(q, bidang) { let dalam = q; const sisa = []; for (const [n, c] of bidang) { const [a, b] = belah(dalam, n, c); if (b.idx.length) sisa.push(b); dalam = a; } return [dalam, sisa]; }
/** Tulis bagian: Map nama -> { engsel:[x,y,z], isi:[potongan] }. */
export async function tulis(doc, peta, berkas, olah) {
  const R = doc.getRoot(); R.listNodes().forEach((n) => n.dispose()); R.listMeshes().forEach((m) => m.dispose()); R.listAccessors().forEach((a) => a.dispose()); R.listAnimations().forEach((a) => a.dispose()); R.listSkins().forEach((a) => a.dispose());
  const buf = R.listBuffers()[0] ?? doc.createBuffer(), sc = R.listScenes()[0]; const acc = (t, a) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf);
  for (const [nama, { engsel: e = [0,0,0], isi }] of peta) { const m = doc.createMesh(nama), n = doc.createNode(nama).setMesh(m).setTranslation(e); sc.addChild(n);
    const per = new Map(); for (const q of isi) if (q.idx.length) { if (!per.has(q.bahan)) per.set(q.bahan, []); per.get(q.bahan).push(q); }
    for (const [bahan, dq] of per) { const pos = [], nor = [], uv = [], idx = []; let o = 0; for (const q of dq) { const pakai = new Map(); for (const i of q.idx) { if (!pakai.has(i)) { pakai.set(i, o++); pos.push(q.pos[i*3]-e[0], q.pos[i*3+1]-e[1], q.pos[i*3+2]-e[2]); nor.push(q.nor[i*3], q.nor[i*3+1], q.nor[i*3+2]); uv.push(q.uv[i*2], q.uv[i*2+1]); } idx.push(pakai.get(i)); } }
      const p = doc.createPrimitive().setMaterial(bahan).setIndices(acc('SCALAR', Uint32Array.from(idx))).setAttribute('POSITION', acc('VEC3', Float32Array.from(pos))).setAttribute('NORMAL', acc('VEC3', Float32Array.from(nor))); if (bahan?.getBaseColorTexture() || bahan?.getNormalTexture() || bahan?.getMetallicRoughnessTexture()) p.setAttribute('TEXCOORD_0', acc('VEC2', Float32Array.from(uv))); m.addPrimitive(p); } }
  if (olah) await olah(doc); await (await io()).write(berkas, doc);
}
