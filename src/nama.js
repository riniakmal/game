// Nama pemain hanya disimpan di perangkat ini. Selalu lewat aman() sebelum masuk ke HTML.
export const PANJANG = 12;
/** Rapikan ketikan: satu spasi, tanpa tanda aneh, paling banyak 12 huruf. */
export const rapikan = (s) => [...String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .'’-]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, PANJANG).join('').trim();
export const namaAnak = (data) => rapikan(data.nama) || (data.karakter === 'hana' ? 'Hana' : 'Hasan');
export const aman = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
