import { calc } from '../edu/calc.js';
import { fmt, parseNum, rupiah } from '../edu/logic.js';
import { sfx } from '../game/audio.js';
import { state, rank, RANKS } from '../game/state.js';

const $ = (s, el = document) => el.querySelector(s);
export const el = (tag, attrs = {}, html) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (html !== undefined) n.innerHTML = html;
  return n;
};
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const layer = () => $('#layer');
// Saat misi menampilkan adegan 3D, kartu menempel di samping agar adegannya terlihat.
let docked = false;
export const dock = (on) => (docked = on);
const stack = [];
export const isBlocking = () => stack.length > 0;
export const closeAll = () => { while (stack.length) stack[stack.length - 1].close(null); };
export const dismissTop = () => { const m = stack[stack.length - 1]; if (m?.dismissible) m.close(null); return !!m; };

/** Jendela modal. Mengembalikan Promise berisi nilai tombol yang ditekan. */
export function modal({ kicker = '', title, html = '', actions = [{ label: 'Tutup', value: true, primary: true }], wide = false, dismissible = false, onMount }) {
  return new Promise((resolve) => {
    const wrap = el('div', { class: docked ? 'scrim side' : 'scrim' });
    const card = el('section', { class: 'card' + (wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title });
    card.innerHTML = `<header>${kicker ? `<p class="kicker">${kicker}</p>` : ''}<h2>${title}</h2>${dismissible ? '<button class="x" aria-label="Tutup">✕</button>' : ''}</header><div class="body">${html}</div><footer></footer>`;
    const entry = { dismissible };
    entry.close = (value) => {
      const i = stack.indexOf(entry);
      if (i < 0) return;
      stack.splice(i, 1);
      wrap.remove();
      resolve(value);
    };
    const foot = $('footer', card);
    for (const a of actions) {
      const b = el('button', { class: a.primary ? 'btn primary' : 'btn' }, a.label);
      b.onclick = () => { sfx('click'); entry.close(a.value); };
      foot.append(b);
    }
    if (dismissible) $('.x', card).onclick = () => entry.close(null);
    wrap.append(card);
    layer().append(wrap);
    stack.push(entry);
    onMount?.($('.body', card), entry.close, card);
    ($('input', card) || $('.btn.primary', card))?.focus({ preventScroll: true });
  });
}

/** Kotak dialog tokoh. */
export function say(who, lines, color = '#35d0ba') {
  return new Promise((resolve) => {
    let i = 0;
    const box = el('div', { class: 'dialog', role: 'dialog', 'aria-label': `Dialog ${who}` });
    box.innerHTML = `<div class="face" style="--c:${color}">${esc(who.replace(/^(Bu|Pak|Bang|Mbak|Dr\.|Kak) /, '')[0])}</div><div><p class="who" style="color:${color}">${esc(who)}</p><p class="line"></p></div><button class="btn primary">Lanjut</button>`;
    const entry = { dismissible: false };
    const show = () => { $('.line', box).innerHTML = lines[i]; $('button', box).textContent = i === lines.length - 1 ? 'Siap' : 'Lanjut'; };
    entry.close = () => {
      const k = stack.indexOf(entry);
      if (k < 0) return;
      stack.splice(k, 1);
      box.remove();
      resolve();
    };
    $('button', box).onclick = () => { sfx('click'); if (++i >= lines.length) entry.close(); else show(); };
    layer().append(box);
    stack.push(entry);
    show();
    $('button', box).focus({ preventScroll: true });
  });
}

export const padHtml = `<details class="scratch"><summary>Kalkulator coret-coret</summary><input id="scratch" autocomplete="off" inputmode="text" placeholder="mis. akar(5^2 + 12^2)" aria-label="Kalkulator"><output id="scratch-out">= …</output></details>`;
export function wireScratch(root) {
  const inp = $('#scratch', root);
  if (!inp) return;
  inp.addEventListener('input', () => {
    const v = calc(inp.value);
    $('#scratch-out', root).textContent = Number.isNaN(v) ? '= …' : '= ' + fmt(v, 4);
  });
}

/**
 * Soal isian angka. `stats` = {hints, mistakes} milik misi.
 * Mengembalikan angka, atau null bila pemain menunda misi.
 */
export async function askNumber({ kicker, title, html, unit = '', hints = [], stats, label = 'Jawabanmu', submit = 'Coba di dunia', cancel = 'Nanti saja' }) {
  let shown = 0, value = null;
  const result = await modal({
    kicker, title,
    html: `${html}<label class="answer"><span>${label}</span><input id="ans" inputmode="decimal" autocomplete="off"><b>${unit}</b></label><p class="warn" id="warn" hidden>Masukkan angka, contoh 12 atau 22,5.</p><div class="hints" id="hints"></div>${hints.length ? '<button class="link" id="hintbtn">Minta petunjuk</button>' : ''}${padHtml}`,
    actions: [{ label: cancel, value: null }],
    onMount(body, close, card) {
      wireScratch(body);
      const inp = $('#ans', body);
      const go = () => {
        const n = parseNum(inp.value);
        if (Number.isNaN(n)) { $('#warn', body).hidden = false; inp.focus(); return; }
        value = n;
        close(true);
      };
      const b = el('button', { class: 'btn primary' }, submit);
      b.onclick = go;
      $('footer', card).append(b);
      inp.addEventListener('keydown', (e) => e.key === 'Enter' && go());
      $('#hintbtn', body)?.addEventListener('click', (e) => {
        $('#hints', body).append(el('p', { class: 'hint' }, hints[shown++]));
        stats.hints++;
        if (shown >= hints.length) e.target.remove();
      });
    },
  });
  return result ? value : null;
}

/** Soal pilihan; mengembalikan indeks atau null. */
export function askChoice({ kicker, title, html, options, hints = [], stats }) {
  let shown = 0;
  return modal({
    kicker, title,
    html: `${html}<div class="choices">${options.map((o, i) => `<button class="choice" data-i="${i}">${o}</button>`).join('')}</div><div class="hints" id="hints"></div>${hints.length ? '<button class="link" id="hintbtn">Minta petunjuk</button>' : ''}`,
    actions: [{ label: 'Nanti saja', value: null }],
    onMount(body, close) {
      body.querySelectorAll('.choice').forEach((b) => (b.onclick = () => close(Number(b.dataset.i))));
      $('#hintbtn', body)?.addEventListener('click', (e) => {
        $('#hints', body).append(el('p', { class: 'hint' }, hints[shown++]));
        stats.hints++;
        if (shown >= hints.length) e.target.remove();
      });
    },
  });
}

export const note = (title, html, { kicker = '', ok = 'Mengerti', wide = false } = {}) =>
  modal({ kicker, title, html, wide, actions: [{ label: ok, value: true, primary: true }] });

export function toast(text, kind = 'info', ms = 3800) {
  const box = $('#toasts');
  const t = el('div', { class: `toast ${kind}` }, text);
  box.append(t);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => t.remove(), ms);
}

export function banner(title, sub = '', kind = 'ok') {
  const b = el('div', { class: `banner ${kind}` }, `<strong>${title}</strong><span>${sub}</span>`);
  layer().append(b);
  setTimeout(() => b.remove(), 2600);
}

// ---------- HUD ----------
const cache = {};
function set(id, html) {
  if (cache[id] !== html) { cache[id] = html; $('#' + id).innerHTML = html; }
}
export function hudStats(hour, stars, escaping) {
  const h = Math.floor(hour), m = Math.floor((hour % 1) * 60);
  set('clock', `${String(h).padStart(2, '0')}.${String(m - (m % 5)).padStart(2, '0')}`);
  set('money', rupiah(state.money));
  const next = RANKS.find(([min]) => min > state.xp);
  set('rank', `${rank(state.xp)} · ${state.xp} XP${next ? ` <small>/ ${next[0]}</small>` : ''}`);
  set('stars', stars ? Array.from({ length: 5 }, (_, i) => `<i class="${i < stars ? 'on' : ''}">★</i>`).join('') : '');
  $('#stars').classList.toggle('escaping', escaping);
}
export const hudObjective = (title, text) => {
  set('obj-title', title || '');
  set('obj-text', text || '');
  $('#objective').hidden = !title;
};
export const hudTimer = (s) => set('obj-timer', s || '');
export const hudPrompt = (text) => { set('prompt', text || ''); $('#prompt').hidden = !text; };
export function hudSpeed(car, limit) {
  $('#speedo').hidden = car === null;
  if (car === null) return;
  const kmh = Math.round(Math.abs(car) * 3.6);
  set('kmh', String(kmh));
  set('limit', limit ? `Batas ${limit}` : '');
  $('#speedo').classList.toggle('over', !!limit && kmh > limit + 4);
}
