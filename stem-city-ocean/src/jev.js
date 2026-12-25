// Klien JEV: pengambil keputusan. Tidak pernah dipanggil bila pemain memilih "Tanpa AI".
export const JEV_URL = 'https://taraka.id/api/jev.php';
export const saring = s => s.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]').replace(/(?:\+?\d[\s.-]?){8,}/g, '[nomor]').slice(0, 300);
export const J = { aktif: false, istirahat: 0, panggilan: 0, terakhir: null };
const tidur = ms => new Promise(r => setTimeout(r, ms));
export async function jev(state, questions) {
  if (!J.aktif) return { ok: false, error: 'AI dimatikan' };
  if (Date.now() < J.istirahat) return { ok: false, error: 'JEV sedang istirahat' };
  for (const ke of [1, 2]) {
    const c = new AbortController(), w = setTimeout(() => c.abort(), 12000);
    try {
      J.panggilan++; const r = await fetch(JEV_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ state: state.slice(0, 8000), questions }), signal: c.signal });
      if (r.status === 429) { J.istirahat = Date.now() + 60000; return { ok: false, error: 'JEV terlalu ramai' }; }
      if (r.status === 502 && ke === 1) { await tidur(1200); continue; }
      const d = await r.json(); J.terakhir = d; return d.ok ? { ok: true, r: d.results } : { ok: false, error: d.error || 'HTTP ' + r.status };
    } catch { J.istirahat = Date.now() + 8000; return { ok: false, error: 'JEV tidak bisa dihubungi' }; } finally { clearTimeout(w); }
  }
  return { ok: false, error: 'JEV sedang gangguan' };
}
export const pilihan = (instructions, criteria) => ({ type: 'choice', instructions, criteria });
export const yaTidak = (instructions, ya, tidak) => ({ type: 'noul', instructions, criteria: { true: ya, false: tidak } });
export const skala = (instructions, criteria) => ({ type: 'score', instructions, criteria });
/** Beberapa kemungkinan teratas, untuk bertanya balik saat ragu. */
export const teratas = (q, n = 3) => Object.entries(q.probabilities || {}).sort((a, b) => b[1] - a[1]).slice(0, n).filter(e => e[1] >= 4).map(e => e[0]);
