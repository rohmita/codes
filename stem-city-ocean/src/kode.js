// Kunci mode AI. Yang disimpan di sini hanya sidik kodenya, supaya kode tidak terbaca di berkas maupun di repositori.
// Ini pagar untuk anak, bukan gembok: pemeriksaan terjadi di peramban, dan layanan JEV sendiri terbuka tanpa token.
const sidik = s => { let a = 0x9e3779b9, b = 0x243f6a88; for (let k = 0; k < 4000; k++) for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i) + k; a = Math.imul(a ^ c, 2654435761); a ^= a >>> 15; b = Math.imul(b ^ c ^ a, 1597334677); b ^= b >>> 13; } return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0'); };
const SIDIK = '50dfba5ec21a1c46';
/** Mengembalikan tanda izin bila kode benar, atau null. Huruf kecil dan spasi dimaafkan. */
export const bukaKode = kode => { const s = sidik('ocean:' + kode.replace(/\s/g, '').toUpperCase()); return s === SIDIK ? s : null; };
export const izinSah = izin => izin === SIDIK;
