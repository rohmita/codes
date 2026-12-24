// Keyboard, mouse (geser untuk memutar kamera), layar sentuh, dan gamepad.
import { clamp, el } from '../util.js';

const MAP = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'run', ShiftRight: 'run', Space: 'jump', KeyE: 'use', Enter: 'use', KeyF: 'car', KeyK: 'punch', KeyH: 'horn',
  KeyM: 'map', KeyJ: 'journal', Tab: 'journal', KeyR: 'radio', KeyP: 'photo', Escape: 'pause',
};

export class Input {
  constructor(canvas, ui) {
    this.held = new Set();
    this.hit = new Set();
    this.lookX = 0;
    this.lookY = 0;
    this.zoom = 0;
    this.stick = { x: 0, y: 0 };
    this.touch = matchMedia('(pointer: coarse)').matches;
    this.padPrev = [];

    addEventListener('keydown', (e) => {
      const a = MAP[e.code];
      if (!a || e.ctrlKey || e.metaKey) return;
      if (e.code === 'Space' || e.code === 'Tab' || e.code.startsWith('Arrow')) e.preventDefault();
      if (!e.repeat) this.hit.add(a);
      this.held.add(a);
    });
    addEventListener('keyup', (e) => this.held.delete(MAP[e.code]));
    addEventListener('blur', () => this.held.clear());

    let drag = null;
    canvas.addEventListener('pointerdown', (e) => {
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, button: e.button };
      try { canvas.setPointerCapture(e.pointerId); } catch { /* abaikan */ }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      this.lookX += dx;
      this.lookY += dy;
    });
    const end = (e) => {
      if (drag && drag.id === e.pointerId) {
        if (drag.moved < 6 && drag.button === 0 && e.pointerType === 'mouse') this.hit.add('punch');
        drag = null;
      }
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom += Math.sign(e.deltaY); }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.buildTouch(ui);
  }

  buildTouch(ui) {
    const pad = el('div', 'touch');
    const stick = el('div', 'stick', '<i></i>');
    const knob = stick.firstChild;
    let id = null;
    const move = (e) => {
      const r = stick.getBoundingClientRect();
      let x = (e.clientX - r.left - r.width / 2) / (r.width / 2.4);
      let y = (e.clientY - r.top - r.height / 2) / (r.height / 2.4);
      const m = Math.hypot(x, y);
      if (m > 1) { x /= m; y /= m; }
      this.stick = { x, y };
      knob.style.transform = `translate(${x * 34}px,${y * 34}px)`;
    };
    stick.addEventListener('pointerdown', (e) => { id = e.pointerId; try { stick.setPointerCapture(id); } catch { /* */ } move(e); });
    stick.addEventListener('pointermove', (e) => e.pointerId === id && move(e));
    const stop = () => { id = null; this.stick = { x: 0, y: 0 }; knob.style.transform = ''; };
    stick.addEventListener('pointerup', stop);
    stick.addEventListener('pointercancel', stop);
    const buttons = el('div', 'tbtns');
    for (const [a, label] of [['jump', 'Rem / Lompat'], ['run', 'Lari / Gas+'], ['punch', 'Pukul'], ['car', 'Naik / Turun'], ['use', 'Aksi']]) {
      const b = el('button', 'tbtn tbtn-' + a, label);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.hit.add(a); this.held.add(a); });
      const up = () => this.held.delete(a);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('pointerleave', up);
      buttons.append(b);
    }
    pad.append(stick, buttons);
    pad.hidden = !this.touch;
    ui.append(pad);
    this.touchEl = pad;
    addEventListener('touchstart', () => { this.touch = true; pad.hidden = false; }, { once: true, passive: true });
  }

  poll(dt) {
    const gp = navigator.getGamepads?.()[0];
    this.pad = { x: 0, y: 0, gas: 0, brake: 0 };
    if (!gp) return;
    const dz = (v) => (Math.abs(v || 0) < 0.15 ? 0 : v);
    this.pad = { x: dz(gp.axes[0]), y: dz(gp.axes[1]), gas: gp.buttons[7]?.value || 0, brake: gp.buttons[6]?.value || 0 };
    this.lookX += dz(gp.axes[2]) * dt * 600;
    this.lookY += dz(gp.axes[3]) * dt * 400;
    const acts = { 0: 'use', 1: 'jump', 2: 'punch', 3: 'car', 5: 'run', 8: 'map', 9: 'pause', 12: 'journal', 13: 'photo', 14: 'radio' };
    for (const [i, a] of Object.entries(acts)) {
      const on = gp.buttons[i]?.pressed;
      if (on && !this.padPrev[i]) this.hit.add(a);
      if (on) this.held.add(a);
      else if (this.padPrev[i]) this.held.delete(a);
      this.padPrev[i] = on;
    }
  }

  // Sumbu gerak gabungan: x kanan(+), y maju(+).
  axis() {
    let x = (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0);
    let y = (this.held.has('up') ? 1 : 0) - (this.held.has('down') ? 1 : 0);
    x += this.stick.x + (this.pad?.x || 0);
    y += -this.stick.y - (this.pad?.y || 0) + (this.pad?.gas || 0) - (this.pad?.brake || 0);
    return { x: clamp(x, -1, 1), y: clamp(y, -1, 1) };
  }
  down(a) { return this.held.has(a); }
  take(a) { return this.hit.delete(a); }
  endFrame() {
    this.hit.clear();
    this.lookX = this.lookY = this.zoom = 0;
  }
}
