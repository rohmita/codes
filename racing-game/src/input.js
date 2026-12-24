// Keyboard, sentuh, dan gamepad disatukan menjadi satu keadaan kontrol.
const MAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake',
  Space: 'drift', ShiftLeft: 'nitro', ShiftRight: 'nitro', KeyN: 'nitro',
};

export class Input {
  constructor(onAction) {
    this.keys = {};
    this.touch = {};
    this.onAction = onAction;
    this.autoGas = true;
    this.padPrev = {};
    addEventListener('keydown', (e) => {
      if (e.target.matches?.('input, textarea')) return;
      const k = MAP[e.code];
      if (k) {
        this.keys[k] = true;
        if (onAction('isDriving')) e.preventDefault();
      }
      if (e.repeat) return;
      const a = { KeyR: 'restart', KeyP: 'pause', Escape: 'pause', KeyC: 'camera', KeyH: 'horn', KeyM: 'music' }[e.code];
      if (a) onAction(a);
    });
    addEventListener('keyup', (e) => { const k = MAP[e.code]; if (k) this.keys[k] = false; });
    addEventListener('blur', () => { this.keys = {}; this.touch = {}; });
  }

  bindTouch(el, name) {
    const set = (v) => (e) => {
      e.preventDefault();
      this.touch[name] = v;
      el.classList.toggle('on', v);
    };
    el.addEventListener('pointerdown', (e) => { el.setPointerCapture?.(e.pointerId); set(true)(e); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, set(false));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  read() {
    const k = this.keys, t = this.touch;
    let steer = (k.right || t.right ? 1 : 0) - (k.left || t.left ? 1 : 0);
    let gas = k.gas || t.gas, brake = k.brake || t.brake, drift = k.drift || t.drift, nitro = k.nitro || t.nitro;
    const pad = navigator.getGamepads?.()?.find?.((p) => p && p.connected);
    if (pad) {
      const x = pad.axes[0] || 0;
      if (Math.abs(x) > 0.15) steer = x;
      const b = (i) => pad.buttons[i]?.pressed;
      if (b(14)) steer = -1;
      if (b(15)) steer = 1;
      gas ||= b(7) || b(0);
      brake ||= b(6);
      drift ||= b(5) || b(2);
      nitro ||= b(4) || b(1);
      for (const [i, a] of [[9, 'pause'], [3, 'restart'], [8, 'camera'], [10, 'horn']]) {
        if (b(i) && !this.padPrev[i]) this.onAction(a);
        this.padPrev[i] = b(i);
      }
    }
    return { steer, throttle: brake ? 0 : gas || this.autoGas ? 1 : 0, brake: brake ? 1 : 0, drift: !!drift, nitro: !!nitro };
  }
}
