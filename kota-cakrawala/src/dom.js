export const $ = (s, r = document) => r.querySelector(s);
export function h(tag, a = {}, ...anak) {
  const [t, ...cls] = tag.split('.'), svg = /^(svg|g|path|rect|circle|line|text|polyline|polygon|defs|linearGradient|stop)$/.test(t), e = svg ? document.createElementNS('http://www.w3.org/2000/svg', t) : document.createElement(t || 'div');
  if (cls.length) e.setAttribute('class', cls.join(' '));
  for (const k in a) { const v = a[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else if (k === 'style' && typeof v === 'object') for (const p in v) p.startsWith('--') ? e.style.setProperty(p, v[p]) : e.style[p] = v[p]; else e.setAttribute(k, v === true ? '' : v); }
  for (const c of anak.flat(9)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c)); return e;
}
export const kosong = e => { e.replaceChildren(); return e; };
export const acak = a => a[Math.floor(Math.random() * a.length)];
export const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const kocok = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const rp = n => 'Rp' + n.toLocaleString('id-ID');
// Ikon garis sederhana, satu keluarga
const I = {
  peta:'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14', misi:'M5 21V4h12l-2 4 2 4H5', kontak:'M4 5h16v11H9l-5 4z', kartu:'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z', rapor:'M5 20V11M12 20V5M19 20v-6', toko:'M4 8h16l-1.500 12h-13zM8 8a4 4 0 018 0', radio:'M4 9h16v11H4zM7 9l10-5M15.500 14.500h.01M7 13h4M7 16h4', atur:'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6', keluar:'M10 4H5v16h5M14 8l5 4-5 4M19 12H9', hp:'M7 2h10v20H7zM11 18.500h2', bicara:'M4 5h16v11H9l-5 4zM8 9h8M8 12h5', mobil:'M3 15v-3l3-1 2-4h7l3 4 3 1v3zM7 15v2M17 15v2', lari:'M13 4h.01M8 21l3-6-3-3 3-5 4 3h3M11 15l4 2v4', lompat:'M12 20V5M6 11l6-6 6 6', rem:'M12 4a8 8 0 100 16 8 8 0 000-16M12 8v5M12 16h.01', gas:'M12 19V6M7 11l5-5 5 5', mundur:'M12 5v13M7 13l5 5 5-5', x:'M5 5l14 14M19 5L5 19', mik:'M12 3a3 3 0 013 3v5a3 3 0 01-6 0V6a3 3 0 013-3M5 11a7 7 0 0014 0M12 18v3', kirim:'M4 12l16-8-6 16-3-6z', otak:'M9 4a3 3 0 00-3 3 3 3 0 00-2 5 3 3 0 002 5 3 3 0 006 1V5a3 3 0 00-3-1M15 4a3 3 0 013 3 3 3 0 012 5 3 3 0 01-2 5 3 3 0 01-6 1', tanda:'M12 21s7-6.500 7-12a7 7 0 00-14 0c0 5.500 7 12 7 12M12 7v4M10 9h4', ulang:'M4 12a8 8 0 0113-6l3 2M20 4v4h-4M20 12a8 8 0 01-13 6l-3-2M4 20v-4h4', kamera:'M3 7h4l2-3h6l2 3h4v13H3zM12 10a3.500 3.500 0 100 7 3.500 3.500 0 000-7', robot:'M5 9h14v10H5zM12 9V5M9 13h.01M15 13h.01M9 16h6M12 4h.01', penuh:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', orang:'M12 4a4 4 0 100 8 4 4 0 000-8M4 21c0-5 4-7 8-7s8 2 8 7', tanya:'M9 9a3 3 0 116 0c0 2-3 2.500-3 4.500M12 17.500h.01' };
export const ikon = (n, s = 22) => { const v = h('svg', { viewBox: '0 0 24 24', width: s, height: s, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }); v.append(h('path', { d: I[n] || I.tanya })); return v; };
