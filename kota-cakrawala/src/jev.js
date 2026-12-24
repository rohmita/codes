// Klien JEV: antrean, batas laju, waktu tunggu, dan status untuk HUD.
const URL_JEV = 'https://taraka.id/api/jev.php';
export const jev = { aktif: true, status: 'siap', ms: 0, panggilan: 0, onStatus: null };
let tahanSampai = 0, gagalBeruntun = 0;
const jejak = [];
function set(s) { if (jev.status !== s) { jev.status = s; jev.onStatus?.(s); } }

// Buang data pribadi sebelum teks anak meninggalkan perangkat.
export function sensor(t) {
  return String(t).slice(0, 300)
    .replace(/\S+@\S+\.\S+/g, '[disembunyikan]')
    .replace(/https?:\/\/\S+/g, '[tautan]')
    .replace(/(\+?\d[\s-]?){8,}/g, '[nomor]')
    .replace(/\b(nama\s?(ku|saya|aku)|namaku|rumahku di|alamat(ku| saya)?|sekolahku di)\s+(adalah\s+)?[^,.!?]+/gi, '$1 [disembunyikan]');
}

// Mengembalikan results, atau null bila harus memakai otak lokal.
export async function tanyaJev(state, questions, { tunggu = 12000, latar = false } = {}) {
  const now = Date.now();
  if (!jev.aktif) { set('mati'); return null; }
  if (now < tahanSampai) { set('jeda'); return null; }
  while (jejak.length && now - jejak[0] > 60000) jejak.shift();
  if (jejak.length >= (latar ? 12 : 26)) return null; // sisakan jatah untuk percakapan
  jejak.push(now);
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), tunggu), t0 = performance.now();
  try {
    if (!latar) set('berpikir');
    let r, d;
    for (let coba = 0; coba < 2; coba++) {
      r = await fetch(URL_JEV, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ state: state.slice(0, 7800), questions }), signal: ctl.signal });
      if (r.status !== 502) break;
    }
    if (r.status === 429) { tahanSampai = Date.now() + 60000; set('jeda'); return null; }
    d = await r.json();
    if (!d.ok) throw new Error(d.error || 'HTTP ' + r.status);
    gagalBeruntun = 0; jev.ms = Math.round(performance.now() - t0); jev.panggilan++; set('daring');
    return d.results;
  } catch (e) {
    if (++gagalBeruntun >= 3) { tahanSampai = Date.now() + 45000; gagalBeruntun = 0; }
    set('luring'); return null;
  } finally { clearTimeout(timer); }
}
