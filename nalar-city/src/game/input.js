// Keyboard, mouse (seret untuk memutar kamera), dan kontrol sentuh.
export function createInput(canvas, touchRoot) {
  const held = new Set(), pressed = new Set();
  const look = { dx: 0, dy: 0, zoom: 0 };
  const stick = { x: 0, y: 0 };
  // Biarkan isian teks dan tombol yang sedang fokus bekerja seperti biasa.
  const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || (e.target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter'));

  addEventListener('keydown', (e) => {
    if (typing(e)) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
  });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', () => held.clear());

  const drags = new Map();
  canvas.addEventListener('pointerdown', (e) => { drags.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    const p = drags.get(e.pointerId);
    if (!p) return;
    look.dx += e.clientX - p[0]; look.dy += e.clientY - p[1];
    drags.set(e.pointerId, [e.clientX, e.clientY]);
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, (e) => drags.delete(e.pointerId));
  canvas.addEventListener('wheel', (e) => { look.zoom += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // joystick sentuh
  const pad = touchRoot.querySelector('#stick'), knob = pad.firstElementChild;
  let stickId = null;
  const moveStick = (e) => {
    const r = pad.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / (r.width / 2);
    let y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    const m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    stick.x = x; stick.y = -y;
    knob.style.transform = `translate(${x * 40}px, ${y * 40}px)`;
  };
  pad.addEventListener('pointerdown', (e) => { stickId = e.pointerId; pad.setPointerCapture(e.pointerId); moveStick(e); });
  pad.addEventListener('pointermove', (e) => e.pointerId === stickId && moveStick(e));
  for (const t of ['pointerup', 'pointercancel']) pad.addEventListener(t, () => { stickId = null; stick.x = stick.y = 0; knob.style.transform = ''; });

  for (const b of touchRoot.querySelectorAll('[data-key]')) {
    const code = b.dataset.key;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); held.add(code); pressed.add(code); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => held.delete(code));
  }

  const down = (...k) => k.some((c) => held.has(c));
  return {
    look,
    axisX: () => Math.max(-1, Math.min(1, (down('KeyD', 'ArrowRight') ? 1 : 0) - (down('KeyA', 'ArrowLeft') ? 1 : 0) + stick.x)),
    axisY: () => Math.max(-1, Math.min(1, (down('KeyW', 'ArrowUp') ? 1 : 0) - (down('KeyS', 'ArrowDown') ? 1 : 0) + stick.y)),
    down,
    hit: (...k) => k.some((c) => pressed.has(c)),
    endFrame() { pressed.clear(); look.dx = look.dy = look.zoom = 0; },
    clear() { held.clear(); pressed.clear(); },
  };
}
