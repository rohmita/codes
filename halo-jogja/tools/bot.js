// Pemain otomatis untuk uji coba. Berjalan dan menyetir lewat input gim,
// jadi fisika, tabrakan, dan tinggi tanah ikut teruji.
(() => {
  const g = window.__jogja;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const hyp = (a, b, c, d) => Math.hypot(a - c, b - d);
  const chan = new MessageChannel();
  let wake = null;
  chan.port1.onmessage = () => wake?.();
  const yieldNow = () => new Promise((r) => { wake = r; chan.port2.postMessage(0); });

  const bot = (window.bot = { quizKey: {}, fails: [], toasts: [], minHp: 100, caught: 0, ticks: 0 });

  const realToast = g.hud.toast.bind(g.hud);
  g.hud.toast = (text, kind) => {
    bot.toasts.push(text);
    if (text.startsWith('Ketahuan')) bot.caught++;
    realToast(text, kind);
  };

  const release = () => g.input.held.clear();
  const press = (a) => g.input.hit.add(a);

  bot.ui = () => {
    if (g.hud.talk) { g.hud.opened = 0; g.hud.advance(true); }
    if (g.hud.modalOpen) {
      const p = g.hud.el.panel;
      const h2 = p.querySelector('h2')?.textContent;
      if (p.querySelector('.choices')) {
        const right = bot.quizKey[h2];
        if (right === undefined) throw new Error('soal tak dikenal: ' + h2);
        p.querySelector(`.choices button[data-i="${right}"]`).click();
        p.querySelector('.done').click();
      } else if (h2 === 'Misi gagal') {
        bot.fails.push(p.querySelector('p').textContent);
        p.querySelector('[data-i="1"]').click();
      }
    }
    if (g.traveling) g.rideSkip?.();
  };

  bot.tick = async (n = 1) => {
    for (let i = 0; i < n; i++) {
      g.tick(0.05);
      bot.ticks++;
      bot.minHp = Math.min(bot.minHp, g.health);
      bot.ui();
      await yieldNow();
    }
  };

  bot.until = async (pred, secs = 30, what = 'kondisi') => {
    for (let i = 0; i < secs * 20; i++) {
      if (pred()) return;
      await bot.tick();
    }
    throw new Error('menunggu terlalu lama: ' + what);
  };

  // ---- pencarian jalur (A* di atas kisi) ----
  bot.path = (tx, tz, { r = 1.5, radius = 0.4, cell = 0.5, rise = 0.62, drop = 1.25, y } = {}) => {
    const R = g.region, s = g.playerPos();
    const key = (i, j) => i * 100000 + j;
    const open = [];
    const push = (n) => {
      open.push(n);
      let i = open.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (open[p].f <= n.f) break;
        open[i] = open[p];
        i = p;
      }
      open[i] = n;
    };
    const pop = () => {
      const top = open[0], last = open.pop();
      if (open.length) {
        let i = 0;
        for (;;) {
          let c = i * 2 + 1;
          if (c >= open.length) break;
          if (c + 1 < open.length && open[c + 1].f < open[c].f) c++;
          if (open[c].f >= last.f) break;
          open[i] = open[c];
          i = c;
        }
        open[i] = last;
      }
      return top;
    };
    const start = { i: Math.round(s.x / cell), j: Math.round(s.z / cell), x: s.x, z: s.z, y: s.y, g: 0, f: 0, prev: null };
    const best = new Map([[key(start.i, start.j), 0]]);
    push(start);
    let count = 0;
    while (open.length && count++ < 400000) {
      const n = pop();
      if (hyp(n.x, n.z, tx, tz) <= r && (y === undefined || Math.abs(n.y - y) < 1.2)) {
        const out = [];
        for (let q = n; q; q = q.prev) out.unshift([q.x, q.z]);
        return out;
      }
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const i = n.i + di, j = n.j + dj, k = key(i, j);
        const cost = n.g + (di && dj ? 1.414 : 1) * cell;
        if (best.has(k) && best.get(k) <= cost) continue;
        const x = i * cell, z = j * cell;
        const h = R.heightAt(x, z);
        if (h - n.y >= rise || n.y - h >= drop) continue;
        const q = { x, z };
        R.collide(q, radius, n.y);
        if (hyp(q.x, q.z, x, z) > 0.12) continue;
        best.set(k, cost);
        push({ i, j, x, z, y: h, g: cost, f: cost + hyp(x, z, tx, tz), prev: n });
      }
    }
    return null;
  };

  // ---- jalan kaki ----
  bot.walk = async (x, z, { r = 1.5, y, run = true, guard = false, secs = 150 } = {}) => {
    if (g.player.vehicle) await bot.getOff();
    await bot.until(() => !g.busy, 30, 'dialog selesai');
    const cell = g.regionId === 'city' ? 1 : 0.5;
    let path = bot.path(x, z, { r, y, cell });
    if (!path) throw new Error(`tak ada jalur ke ${x},${z} di ${g.regionId} dari ${JSON.stringify([g.player.x, g.player.y, g.player.z].map((v) => +v.toFixed(1)))}`);
    let k = 1, still = 0, waited = 0, last = [g.player.x, g.player.z];
    for (let t = 0; t < secs * 20; t++) {
      const p = g.player;
      if (hyp(p.x, p.z, x, z) <= r + 0.3 && (y === undefined || Math.abs(p.y - y) < 1.2)) { release(); await bot.tick(); return; }
      while (k < path.length - 1 && hyp(p.x, p.z, ...path[k]) < 0.7) k++;
      const w = path[Math.min(k, path.length - 1)];
      g.camYaw = Math.atan2(w[0] - p.x, w[1] - p.z);
      release();
      let go = true;
      if (guard) {
        const ahead = path[Math.min(k + 2, path.length - 1)];
        const seen = g.state.city.peds.some((s) => s.sees && (s.sees(ahead[0], ahead[1], false) || s.sees(p.x, p.z, false)));
        if (seen && waited < 160) { waited++; go = false; } else if (!seen) waited = 0;
      }
      if (go) {
        g.input.held.add('up');
        if (run) g.input.held.add('run');
      }
      await bot.tick();
      if (go && t % 20 === 19) {
        still = hyp(p.x, p.z, ...last) < 0.6 ? still + 1 : 0;
        last = [p.x, p.z];
        if (still >= 2) {
          path = bot.path(x, z, { r, y, cell });
          if (!path) throw new Error(`jalur buntu ke ${x},${z}`);
          k = 1;
          if (still > 6) throw new Error(`tersangkut di ${p.x.toFixed(1)},${p.z.toFixed(1)} menuju ${x},${z}`);
        }
      }
    }
    throw new Error(`terlalu lama berjalan ke ${x},${z}`);
  };

  // ---- kendaraan ----
  bot.mount = async (filter) => {
    const list = g.state[g.regionId].vehicles.filter((v) => !v.driver && filter(v));
    const p = g.player;
    list.sort((a, b) => hyp(a.x, a.z, p.x, p.z) - hyp(b.x, b.z, p.x, p.z));
    const v = list[0];
    if (!v) throw new Error('kendaraan tidak ada');
    await bot.walk(v.x, v.z, { r: v.spec.len + 1.3 });
    press('car');
    await bot.tick(3);
    if (!g.player.vehicle) { press('use'); await bot.tick(3); }
    if (!g.player.vehicle) throw new Error('gagal naik ' + v.type);
    return g.player.vehicle;
  };
  bot.getOff = async () => {
    release();
    g.input.held.add('jump');
    await bot.until(() => !g.player.vehicle || Math.abs(g.player.vehicle.speed) < 1, 10, 'berhenti');
    release();
    press('car');
    await bot.tick(3);
  };

  // Rute lewat simpang jalan kota.
  const roads = (x, z, tx, tz, radius) => {
    const N = g.region.graph;
    const near = (px, pz) => N.reduce((best, n, i) => (hyp(n.x, n.z, px, pz) < hyp(N[best].x, N[best].z, px, pz) ? i : best), 0);
    const a = near(x, z), b = near(tx, tz);
    const prev = new Map([[a, a]]), q = [a];
    while (q.length) {
      const n = q.shift();
      for (const m of N[n].next) if (!prev.has(m)) { prev.set(m, n); q.push(m); }
    }
    const ids = [];
    for (let n = b; n !== a && prev.has(n); n = prev.get(n)) ids.unshift(n);
    // keluar dari halaman dulu lewat jalur bebas halangan
    const out = bot.path(N[a].x, N[a].z, { r: 5, radius, cell: 2, rise: 1, drop: 1.6 }) || [[x, z], [N[a].x, N[a].z]];
    // simpang pertama dilewati bila kita sudah berada di depannya
    const f = ids[0] !== undefined ? N[ids[0]] : null;
    const skip = f && hyp(x, z, f.x, f.z) < hyp(N[a].x, N[a].z, f.x, f.z) && !g.region.blocked(x, z, f.x, f.z);
    return [...(skip ? [[x, z]] : out), ...ids.map((i) => [N[i].x, N[i].z]), [tx, tz]];
  };

  // Menyetir menuju target (boleh berubah tiap saat) sampai done() benar.
  bot.drive = async (target, done, { cap = 14, secs = 120, stop = false, slowNear = 0 } = {}) => {
    let path = null, k = 0, plan = 0, stuck = 0, rev = 0, last = null;
    for (let t = 0; t < secs * 20; t++) {
      if (done()) { release(); return t / 20; }
      const v = g.player.vehicle;
      if (!v) throw new Error('turun dari kendaraan tanpa sengaja');
      if (g.busy) { release(); await bot.tick(); continue; }
      const tg = target();
      if (!tg) { release(); await bot.tick(); continue; }
      const [tx, tz] = tg;
      const d = hyp(v.x, v.z, tx, tz);
      // di kota rute hanya dihitung ulang bila sasaran berpindah jauh atau macet
      if (--plan <= 0 || !last || hyp(tx, tz, ...last) > (g.region.graph ? 16 : 8)) {
        if (d > 30 && g.region.graph) path = roads(v.x, v.z, tx, tz, v.radius + 0.4);
        else path = d > 12 ? bot.path(tx, tz, { r: 4, radius: v.radius + 0.4, cell: 2, rise: 1, drop: 1.6 }) : null;
        k = 1;
        plan = g.region.graph && d > 30 ? 400 : 30;
        last = [tx, tz];
      }
      let w = [tx, tz];
      // sasaran dekat dan terlihat: langsung saja
      const direct = d < 30 && !g.region.blocked(v.x, v.z, tx, tz);
      if (path && d > 12 && !direct) {
        while (k < path.length - 1 && hyp(v.x, v.z, ...path[k]) < 5) k++;
        w = path[Math.min(k, path.length - 1)];
      }
      const err = wrap(Math.atan2(w[0] - v.x, w[1] - v.z) - v.yaw);
      release();
      let want = Math.abs(err) > 0.9 ? 3.5 : Math.abs(err) > 0.4 ? 6 : cap;
      // melambat sebelum tikungan jalan
      if (path && g.region.graph && k < path.length - 1 && hyp(v.x, v.z, ...w) < 6 + v.speed * 0.7) {
        const n = path[k + 1];
        const turn = Math.abs(wrap(Math.atan2(n[0] - w[0], n[1] - w[1]) - Math.atan2(w[0] - v.x, w[1] - v.z)));
        if (turn > 0.6) want = Math.min(want, 7);
      }
      if (slowNear && d < slowNear) want = Math.min(want, 1.8 + d * 0.3);
      if (stop && d < 5) want = 0;
      if (rev > 0) {
        rev--;
        g.input.held.add('down');
        g.input.held.add(err > 0 ? 'right' : 'left');
      } else {
        if (err > 0.06) g.input.held.add('left');
        else if (err < -0.06) g.input.held.add('right');
        if (v.speed < want) g.input.held.add('up');
        else if (v.speed > want + 2.5) g.input.held.add('down');
        if (cap > 16) g.input.held.add('run');
        if (want === 0 || v.speed > want + 5) g.input.held.add('jump');
        stuck = want > 1 && Math.abs(v.speed) < 0.6 ? stuck + 1 : 0;
        if (stuck > 25) { rev = 22; stuck = 0; plan = 0; }
      }
      await bot.tick();
    }
    const v = g.player.vehicle;
    throw new Error(`menyetir terlalu lama; posisi ${v?.x.toFixed(1)},${v?.z.toFixed(1)} target ${JSON.stringify(target())}`);
  };

  bot.press = async (a = 'use') => { press(a); await bot.tick(3); };
  bot.release = release;

  // Naik Bus Wisata lewat halte, persis seperti pemain.
  bot.travel = async (to) => {
    if (g.regionId === to) return;
    const h = g.region.halteSpot;
    await bot.walk(h.x, h.z, { r: 1.5 });
    await bot.press('use');
    await bot.until(() => g.hud.modalOpen, 5, 'panel halte');
    g.hud.el.panel.querySelector(`button[data-k="${to}"][data-m="bus"]`).click();
    await bot.until(() => g.regionId === to && !g.traveling, 20, 'perjalanan bus');
  };

  bot.startMission = async () => {
    const def = g.mission, gv = def.giver;
    await bot.travel(gv.region);
    await bot.walk(gv.x, gv.z, { r: 2.6 });
    await bot.press('use');
    if (!g.run) throw new Error('misi tidak mulai: ' + def.id);
    await bot.until(() => !g.busy, 40, 'dialog pembuka');
  };
  bot.finished = (n) => () => g.save.mission > n;
})();
