// Keyboard, mouse, dan sentuh.
import { $ } from '../ui/dom.js';

export function setupInput(app) {
  const viewEl = $('#view');
  const held = new Set();
  const stick = { x: 0, y: 0 };
  let jumpHeld = false;

  const moveKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight'];
  const typing = () => ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);

  addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      if (app.modals.current && app.modals.current !== 'title') app.modals.close();
      else if (app.view.mode === 'build' && !app.modals.current) app.toggleView();
      return;
    }
    if (app.modals.current || typing() || e.altKey || e.metaKey) return;
    if (moveKeys.includes(e.code)) {
      held.add(e.code);
      // spasi pada tombol yang sedang fokus tidak boleh ikut menekannya
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      return;
    }
    if (e.ctrlKey && e.code !== 'KeyZ') return;
    const map = {
      KeyE: () => app.keyAction('use'), KeyR: () => app.keyAction('rotate'), KeyQ: () => app.keyAction('remove'),
      KeyV: () => app.toggleView(), KeyI: () => app.toggleInspect(), KeyP: () => app.togglePause(), Period: () => app.step(),
      KeyZ: () => app.undo(), KeyM: () => app.modals.map(), KeyT: () => app.runCheck(), KeyH: () => app.hint(),
    };
    if (map[e.code]) {
      e.preventDefault();
      map[e.code]();
    } else if (/^Digit[1-9]$/.test(e.code)) app.selectIndex(Number(e.code.slice(5)) - 1);
  });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', () => { held.clear(); jumpHeld = false; });

  // ---------- kanvas ----------
  const canvas = app.view.canvas;
  const pointers = new Map();
  let pinch = null;

  const local = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const locked = () => document.pointerLockElement === canvas;
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  // Geseran cepat jangan dianggap "lemparan" oleh browser: kalau tidak, ketukan tombol sesudahnya tertelan.
  for (const el of [canvas, $('#stick')]) {
    for (const type of ['touchmove', 'touchend']) {
      el.addEventListener(type, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    }
  }

  const look = (dx, dy) => {
    app.player.yaw -= dx * 0.0042;
    app.player.pitch = Math.max(-1.45, Math.min(1.45, app.player.pitch - dy * 0.0042));
  };

  const pan = (dx, dy) => {
    const v = app.view;
    if (!v.fitCenter) return;
    const c = v.fitCenter;
    const a = v.project(c.x, c.y, c.z);
    const b = v.project(c.x + 1, c.y, c.z);
    const unit = Math.max(4, Math.abs(b.x - a.x));
    v.pan.x = Math.max(-14, Math.min(14, v.pan.x - dx / unit));
    v.pan.z = Math.max(-14, Math.min(14, v.pan.z - dy / unit));
  };

  const paintable = () => app.view.mode === 'build' && app.tool === 'place' && app.selected === 'wire';

  canvas.addEventListener('pointerdown', (e) => {
    app.audio.start();
    if (e.pointerType === 'touch') app.useTouch();
    if (locked()) {
      app.actAtCenter(e.button === 2 ? 'remove' : 'main');
      return;
    }
    const p = local(e);
    canvas.setPointerCapture?.(e.pointerId);
    const state = { x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false, button: e.button, type: e.pointerType, paint: null };
    pointers.set(e.pointerId, state);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
      for (const s of pointers.values()) { s.moved = true; s.paint = null; }
    } else if (paintable() && e.button === 0) {
      const t = app.view.pick(p.x, p.y);
      if (t && (!t.comp || t.comp.comp.t === 'wire')) state.paint = { x: t.x, z: t.z, started: false };
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (locked()) {
      look(e.movementX, e.movementY);
      return;
    }
    const p = local(e);
    const s = pointers.get(e.pointerId);
    if (e.pointerType === 'mouse') app.hoverPoint = p;
    if (!s) return;
    const dx = p.x - s.x;
    const dy = p.y - s.y;
    s.x = p.x;
    s.y = p.y;
    if (Math.hypot(p.x - s.sx, p.y - s.sy) > 8) s.moved = true;
    if (pinch && pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const cx = (a.x + b.x) / 2;
      const cy = (a.y + b.y) / 2;
      if (app.view.mode === 'build') {
        app.view.zoom = Math.max(0.7, Math.min(3.5, app.view.zoom * (d / (pinch.d || d))));
        pan(cx - pinch.cx, cy - pinch.cy);
      }
      pinch = { d, cx, cy };
      return;
    }
    if (!s.moved) return;
    if (app.view.mode === 'walk') look(dx, dy);
    else if (s.paint) app.paint(s.paint, app.view.pick(p.x, p.y));
    else pan(dx, dy);
  });

  const release = (e) => {
    const s = pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (!s || s.moved || e.type === 'pointercancel') return;
    const kind = s.button === 2 ? 'remove' : 'main';
    if (app.view.mode === 'walk' && s.type === 'mouse' && canvas.requestPointerLock) {
      // klik pertama mengunci penunjuk; bila tidak bisa, klik langsung bekerja di posisi penunjuk
      if (!app.lockFailed) {
        try {
          const req = canvas.requestPointerLock();
          req?.catch?.(() => { app.lockFailed = true; });
          return;
        } catch {
          app.lockFailed = true;
        }
      }
    }
    app.actAt(local(e), kind);
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !pointers.has(e.pointerId)) app.hoverPoint = null; });
  document.addEventListener('pointerlockerror', () => { app.lockFailed = true; });

  viewEl.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (app.view.mode === 'build') app.view.zoom = Math.max(0.7, Math.min(3.5, app.view.zoom * (e.deltaY < 0 ? 1.12 : 0.89)));
    else app.cycle(e.deltaY < 0 ? -1 : 1);
  }, { passive: false });

  // ---------- kendali sentuh ----------
  const stickEl = $('#stick');
  const nub = $('#nub');
  let stickId = null;
  const moveStick = (e) => {
    const r = stickEl.getBoundingClientRect();
    const rad = r.width / 2;
    let x = (e.clientX - r.left - rad) / (rad * 0.75);
    let y = (e.clientY - r.top - rad) / (rad * 0.75);
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    stick.x = x;
    stick.y = y;
    nub.style.transform = `translate(${x * rad * 0.6}px, ${y * rad * 0.6}px)`;
  };
  stickEl.addEventListener('pointerdown', (e) => { stickId = e.pointerId; stickEl.setPointerCapture?.(e.pointerId); app.audio.start(); moveStick(e); });
  stickEl.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) moveStick(e); });
  const endStick = (e) => {
    if (e.pointerId !== stickId) return;
    stickId = null;
    stick.x = stick.y = 0;
    nub.style.transform = '';
  };
  stickEl.addEventListener('pointerup', endStick);
  stickEl.addEventListener('pointercancel', endStick);

  for (const btn of document.querySelectorAll('#pad button')) {
    const kind = btn.dataset.touch;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      app.audio.start();
      if (kind === 'jump') jumpHeld = true;
      else app.actAtCenter(kind === 'place' ? 'place' : kind);
    });
    if (kind === 'jump') for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) btn.addEventListener(ev, () => { jumpHeld = false; });
  }

  const down = (...codes) => codes.some((c) => held.has(c));
  return {
    read() {
      return {
        forward: (down('KeyW', 'ArrowUp') ? 1 : 0) - (down('KeyS', 'ArrowDown') ? 1 : 0) - stick.y,
        strafe: (down('KeyD', 'ArrowRight') ? 1 : 0) - (down('KeyA', 'ArrowLeft') ? 1 : 0) + stick.x,
        jump: down('Space') || jumpHeld,
        sprint: down('ShiftLeft', 'ShiftRight'),
      };
    },
    clear() { held.clear(); },
  };
}
