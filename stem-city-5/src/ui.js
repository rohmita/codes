// Lapisan layar: kartu misi, bicara, jendela, penanda, dan peta kecil.
import { G, S, V, clamp, nf, wait } from './core.js';
import { W, dyn, npcs, catAt, sky } from './world.js';
import { levelOf, xpFor, LEVELS, PESAN } from './data.js';
import { sfx, speak, hush } from './audio.js';
export const $ = i => document.getElementById(i);
export const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const IC = { peta: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-25 12 12)"/>', jurnal: '<path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6"/>', set: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', KeyF: '<path d="M12 3c3 3 4 7 4 11H8c0-4 1-8 4-11zM8 12l-4 4v3l4-2M16 12l4 4v3l-4-2M12 17v4"/>', ShiftLeft: '<path d="M5 5l7 7-7 7M12 5l7 7-7 7"/>', Space: '<path d="M12 20V5M5 11l7-7 7 7"/>', KeyC: '<path d="M12 4v15M5 13l7 7 7-7"/>', KeyR: '<circle cx="12" cy="12" r="2"/><path d="M7 7a7 7 0 0 0 0 10M17 7a7 7 0 0 1 0 10M4 4a11 11 0 0 0 0 16M20 4a11 11 0 0 1 0 16"/>', KeyE: '<path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11V4.5a1.5 1.5 0 0 1 3 0V11V6a1.5 1.5 0 0 1 3 0v8c0 4-2 7-6 7s-5-2-7-6l-1.500-3a1.500 1.500 0 0 1 2.600-1.500L8 13"/>', star: '<path d="M12 2.500l3 6.300 6.900.9-5 4.800 1.200 6.900L12 18l-6.100 3.400 1.200-6.900-5-4.800 6.900-.9z" stroke="none"/>' };
export const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
export const starRow = n => `<div class="bintang" role="img" aria-label="${n} dari 3 bintang">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= n ? 'n' : ''}">${IC.star}</svg>`).join('')}</div>`;
export function initUI() { $('bPeta').innerHTML = ico('peta'); $('bJur').innerHTML = ico('jurnal'); $('bSet').innerHTML = ico('set'); document.querySelectorAll('#tbl button').forEach(b => b.innerHTML = ico(b.dataset.k)); $('pesan').innerHTML = PESAN.map(() => '<i></i>').join(''); }

// ---------- pesan singkat ----------
let tt; export function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('s'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('s'), 2900); }
let bt; export function banner(a, b, ms = 4200) { const e = $('ban'); e.children[0].textContent = a; e.children[1].textContent = b; e.classList.add('s'); clearTimeout(bt); bt = setTimeout(() => e.classList.remove('s'), ms); }
export async function fade(fn) { $('fade').classList.add('s'); await wait(370); await fn(); await wait(120); $('fade').classList.remove('s'); }

// ---------- bicara ----------
let bid = 0, bto;
function fill(head, sub, text, opts, input) {
  const b = $('bic'); bid++; clearTimeout(bto); b.hidden = false; b.innerHTML = '';
  if (head) { const h = document.createElement('header'); h.innerHTML = '<b></b><span></span>'; h.children[0].textContent = head; h.children[1].textContent = sub || ''; b.append(h); }
  const p = document.createElement('p'); p.textContent = text; b.append(p);
  if (opts?.length) { const o = document.createElement('div'); o.className = 'op'; for (const q of opts) { const k = document.createElement('button'); k.type = 'button'; k.textContent = q.t; if (q.g) k.className = 'g'; k.onclick = e => { e.stopPropagation(); sfx('klik'); q.fn?.(); }; o.append(k); } b.append(o); }
  if (input) { const f = document.createElement('form'); f.autocomplete = 'off'; f.innerHTML = '<input maxlength="160" aria-label="Tulis pertanyaanmu"><button class="bt">Tanya</button>'; f.children[0].placeholder = input.ph; f.onsubmit = e => { e.preventDefault(); const v = f.children[0].value.trim(); if (v) input.fn(v); }; b.append(f); }
  b.scrollTop = 0; return bid;
}
export function zsay(text, opts, dur) { if (G.dialog) { toast(text.length > 90 ? text.slice(0, 88) + '…' : text); return; } const id = fill('', '', text, opts); if (G.zetta) { G.zetta.userData.talk = Math.min(6, text.length / 16); } sfx('zetta'); speak(text); bto = setTimeout(() => { if (bid === id && !G.dialog) $('bic').hidden = true; }, dur || (3200 + text.length * 62 + (opts?.length ? 9000 : 0))); }
export function mood(m, t = 3) { if (G.zetta) { G.zetta.userData.mood = m; G.zetta.userData.moodT = t; } }
export function dlg(head, sub, text, opts, input) { G.dialog = true; document.body.classList.add('dlg'); fill(head, sub, text, opts, input); }
export function endDlg() { G.dialog = false; G.talkTo = null; document.body.classList.remove('dlg'); bid++; $('bic').hidden = true; hush(); }
export const hideSay = () => { if (!G.dialog) $('bic').hidden = true; };
/** Rangkaian kalimat; selesai saat pemain menekan Lanjut di kalimat terakhir. */
export function lines(head, sub, arr, who, last = 'Lanjut') { return new Promise(res => { let i = 0; const nx = () => { if (i >= arr.length) { res(); return; } const l = arr[i++], z = Array.isArray(l); dlg(z ? 'Zetta' : head, z ? '' : sub, z ? l[0] : l, [{ t: i === arr.length ? last : 'Lanjut', fn: nx }]); if (z) { if (G.zetta) G.zetta.userData.talk = 2; mood(l[1] || 'ok', 4); speak(l[0]); } else speak(l, who); G.dlgNext = nx; }; nx(); }); }

// ---------- jendela ----------
let onC = null, lastF = null;
export function modal(title, build, o = {}) {
  if (!$('modal').hidden) closeModal(true); lastF = document.activeElement; const m = $('modal'); m.innerHTML = ''; const w = document.createElement('div'); w.className = 'win' + (o.small ? ' s' : ''); w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', title);
  const h = document.createElement('header'); h.innerHTML = `<h2></h2>${o.lock ? '' : `<button class="x" aria-label="Tutup">${ico('x')}</button>`}`; h.children[0].textContent = title; if (!o.lock) h.children[1].onclick = () => closeModal(); const c = document.createElement('div'); c.className = 'isi'; w.append(h, c); m.append(w); m.hidden = false; G.modal = true; G.lock = !!o.lock; onC = o.onClose || null; build(c, w); if (!G.touch) (w.querySelector(o.focus || '.isi button, .isi input') || w).focus?.({ preventScroll: true }); return w;
}
export function closeModal(silent) { const m = $('modal'); if (m.hidden) return; m.hidden = true; m.innerHTML = ''; G.modal = false; G.lock = false; const f = onC; onC = null; if (f && silent !== 'done') f(); lastF?.blur?.(); }
$('modal').addEventListener('pointerdown', e => { if (e.target === $('modal') && !G.lock) closeModal(); });

// ---------- papan ----------
export function drawPesan(newFrom = -1) { const n = Object.keys(S.stars).filter(k => +k < 7).length * 5; [...$('pesan').children].forEach((e, i) => { e.className = i < n ? 'a' + (PESAN[i] ? ' n' : '') : ''; }); }
export function gainXP(n, why) { const a = levelOf(S.xp); S.xp += n; const b = levelOf(S.xp); drawLv(); if (b > a) { toast(`Naik ke Level ${b}: ${LEVELS[b - 1]}!`); sfx('menang'); } else if (why) toast(`+${n} poin. ${why}`); }
export function drawLv() { const l = levelOf(S.xp), a = xpFor(l), b = xpFor(l + 1); $('lvT').textContent = `Lv ${l} ${LEVELS[l - 1]}`; $('lvB').style.width = (l >= 10 ? 100 : (S.xp - a) / (b - a) * 100) + '%'; }
export const distTxt = d => d < 1000 ? Math.max(1, Math.round(d)) + ' m' : nf(d / 1000, 1) + ' km';
let hT = 0; const v = V();
export function tickHUD(dt, P, tgt, f, light) {
  hT -= dt; const m = $('tanda');
  if (tgt && !G.modal && !G.dialog) {
    const dist = tgt.distanceTo(P.pos); v.copy(tgt).project(G.cam); const back = v.z > 1, w = innerWidth, h = innerHeight; let x = (v.x * .5 + .5) * w, y = (-v.y * .5 + .5) * h; if (back) { x = w - x; y = h - y; if (Math.abs(x - w / 2) < w * .3) x = x > w / 2 ? w : 0; }
    x = clamp(x, 34, w - 34); y = clamp(y - 30, h * .3, h - 178); m.style.transform = `translate(${x}px,${y}px) translateX(-50%)`; m.hidden = dist < 3; if (hT <= 0) m.children[1].textContent = distTxt(dist);
  } else m.hidden = true;
  if (hT > 0) return; hT = .16;
  $('gV').textContent = (f ? nf(G.gNow, 1) : '0') + ' m/s²'; $('gT').textContent = f ? (G.gNow >= 9.3 && G.gNow <= 10.3 ? 'seperti Bumi' : `lompat ${nf(9.8 / Math.max(.3, G.gNow), 1)}×`) : 'melayang'; $('ltV').textContent = Math.round(light * 100) + '%'; $('ltB').style.width = Math.min(100, light * 100) + '%';
  $('zE').style.strokeDasharray = `${S.power * 1.319} 132`;
  const u = G.zetta?.userData; if (u) { const x = $('zC').getContext('2d'); x.drawImage(u.face.tex.image, 0, 0, 64, 48); }
  mini(P, tgt, f);
}
const mx = $('mini').getContext('2d'), a = V(), b = V();
function mini(P, tgt, f) {
  const c = 120, x = mx; x.clearRect(0, 0, 240, 240); x.save(); x.beginPath(); x.arc(c, c, 118, 0, 7); x.clip(); x.fillStyle = f ? (W[f.w.id].warna) : '#150d2c'; x.globalAlpha = f ? .42 : 1; x.fillRect(0, 0, 240, 240); x.globalAlpha = 1; const fw = G.camF, rt = G.camR, rg = f ? (f.w.R < 30 ? 26 : 62) : 700; x.strokeStyle = '#ffffff30'; x.lineWidth = 2; for (const r of [40, 80]) { x.beginPath(); x.arc(c, c, r, 0, 7); x.stroke(); }
  const plot = (p, col, r, clampIt, sh) => { a.copy(p).sub(P.pos); const L = a.length(); let X = a.dot(rt), Y = a.dot(fw); const D = Math.hypot(X, Y) || 1; let k = L / rg * 112; if (k > 106) { if (!clampIt) return; k = 106; } X = X / D * k; Y = Y / D * k; x.fillStyle = col; x.beginPath(); if (sh) { x.rect(c + X - r, c - Y - r, r * 2, r * 2); } else x.arc(c + X, c - Y, r, 0, 7); x.fill(); };
  if (f) { for (const n of npcs) if (n.w === f.w.id && !n.off) plot(n.pos, '#fff', 7); for (const q of G.vehicles || []) if (q.on && q !== P.ride) plot(q.g.position, '#17a89b', 8, false, 1); } else for (const k in W) if (W[k].kind !== 'point' || S.cur >= 7) plot(W[k].pos, W[k].warna, 9, true);
  if (tgt) plot(tgt, '#ffc531', 11, true); x.translate(c, c); x.fillStyle = '#fff'; x.strokeStyle = '#1d1436'; x.lineWidth = 3; x.rotate(G.miniRot || 0); x.beginPath(); x.moveTo(0, -14); x.lineTo(10, 11); x.lineTo(0, 5); x.lineTo(-10, 11); x.closePath(); x.fill(); x.stroke(); x.restore();
}
