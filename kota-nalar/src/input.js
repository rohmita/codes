// Masukan: papan ketik, tetikus (geser kamera), dan kendali sentuh.
import { clamp } from './util.js';
export class Input {
  constructor(G) {
    this.G = G; this.k = {}; this.jx = 0; this.jy = 0; this.btn = {}; this.hit = {}; this.touch = matchMedia('(pointer:coarse)').matches || new URLSearchParams(location.search).has('hp');
    const map = { KeyW: 'up', ArrowUp: 'up', KeyS: 'dn', ArrowDown: 'dn', KeyA: 'lf', ArrowLeft: 'lf', KeyD: 'rt', ArrowRight: 'rt', ShiftLeft: 'run', ShiftRight: 'run', Space: 'jump', KeyE: 'act', Enter: 'act', KeyF: 'car', KeyM: 'map', KeyH: 'horn', KeyG: 'call', KeyR: 'radio', Escape: 'esc', KeyP: 'esc', Tab: 'esc' };
    addEventListener('keydown', e => { if (e.target.matches?.('input,textarea')) return; const a = map[e.code]; if (!a) return; if (G.playing() || ['esc', 'map'].includes(a)) { if (e.target.tagName === 'BUTTON' && e.code === 'Enter' && !G.playing()) return; e.preventDefault(); } if (!e.repeat) { this.k[a] = 1; if (G.playing() || a === 'esc' || a === 'map') G.press(a); } });
    addEventListener('keyup', e => { const a = map[e.code]; if (a) this.k[a] = 0; }); addEventListener('blur', () => { this.k = {}; });
    const cv = G.canvas; let ptr = null; cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => { if (ptr === null) { ptr = e.pointerId; this.px = e.clientX; this.py = e.clientY; try { cv.setPointerCapture(ptr); } catch { } } });
    cv.addEventListener('pointermove', e => { if (e.pointerId !== ptr) return; const m = e.pointerType === 'touch' ? 1.35 : 1; G.cam?.drag((e.clientX - this.px) * m, (e.clientY - this.py) * m); this.px = e.clientX; this.py = e.clientY; }); const up = e => { if (e.pointerId === ptr) ptr = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { if (G.cam) G.cam.zoom = clamp(G.cam.zoom + Math.sign(e.deltaY) * .08, .7, 1.5); }, { passive: true });
    // Tongkat kendali
    const st = document.getElementById('stick'), kn = st.firstElementChild; let sp = null; const mv = e => { const r = st.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / (R * .72), y = (e.clientY - r.top - R) / (R * .72); const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } this.jx = x; this.jy = -y; this.jm = m; kn.style.transform = `translate(${x * R * .55}px,${y * R * .55}px)`; };
    st.addEventListener('pointerdown', e => { sp = e.pointerId; st.setPointerCapture(sp); mv(e); }); st.addEventListener('pointermove', e => { if (e.pointerId === sp) mv(e); }); const su = e => { if (e.pointerId !== sp) return; sp = null; this.jx = this.jy = this.jm = 0; kn.style.transform = ''; }; st.addEventListener('pointerup', su); st.addEventListener('pointercancel', su); st.addEventListener('lostpointercapture', su);
    document.querySelectorAll('[data-hold]').forEach(b => { const a = b.dataset.hold; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); this.btn[a] = 1; b.classList.add('on'); G.press(a); }); const u = () => { this.btn[a] = 0; b.classList.remove('on'); }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); b.addEventListener('lostpointercapture', u); });
    document.querySelectorAll('[data-tap]').forEach(b => b.addEventListener('click', () => G.press(b.dataset.tap)));
  }
  h(a) { return this.k[a] || this.btn[a] ? 1 : 0; }
  walk() { let x = this.h('rt') - this.h('lf') + this.jx, y = this.h('up') - this.h('dn') + this.jy; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } return { x, y, run: !!this.h('run') || (this.jm || 0) > 1.12 || this.G.save?.set?.autorun, jump: !!this.h('jump') }; }
  drive() { return { thr: clamp(this.h('up') + this.h('gas') - this.h('dn') - this.h('brk'), -1, 1), st: clamp(this.h('rt') - this.h('lf') + this.jx * 1.1, -1, 1), hb: !!this.h('jump') }; }
  reset() { this.k = {}; this.btn = {}; }
}
