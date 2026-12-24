// Perekat: menghubungkan permainan, dunia 3D, dan antarmuka.
import { Game, TICK_SECONDS } from './game/state.js';
import { Player } from './game/player.js';
import { setupInput } from './game/input.js';
import { Audio } from './game/audio.js';
import { View } from './render/view.js';
import { BLOCK_TILES } from './render/textures.js';
import { $, h } from './ui/dom.js';
import { renderPanel, updateLive } from './ui/panel.js';
import { Modals } from './ui/modals.js';
import { Minimap } from './ui/minimap.js';
import { drawInspect, describe } from './ui/inspect.js';
import { drawIcon } from './ui/icons.js';
import { loadProgress, saveProgress, isUnlocked, sandboxUnlocked, recordStats, SAVE_KEY } from './logic/progress.js';
import { COMPONENTS } from './logic/components.js';
import { questById, paletteFor, COMP_Y, MISSIONS } from './logic/missions.js';
import { BLOCK_NAMES } from './logic/worldgen.js';
import { isDaytime } from './render/daytime.js';

const INTERACTIVE = ['lever', 'plate', 'light', 'water', 'shape', 'color', 'delay', 'memory', 'clock'];
const BLOCK_ITEMS = [8, 3, 2, 7, 12, 6, 15].map((id) => `block:${id}`);
const SANDBOX_ITEMS = ['wire', 'cross', 'source', 'lever', 'plate', 'light', 'water', 'and', 'or', 'not', 'xor', 'delay', 'lamp', 'door', 'pump', 'bridge', 'conveyor'];
const SMA_ITEMS = ['nand', 'nor', 'clock', 'memory'];
const ARROWS = ['↑', '→', '↓', '←'];

function storage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

async function start() {
  try {
    await Promise.all([document.fonts.load('700 40px "Chakra Petch"'), document.fonts.load('16px "Atkinson Hyperlegible"')]);
  } catch { /* huruf cadangan dipakai */ }

  const store = storage();
  const progress = loadProgress(store);
  const game = new Game(progress);
  const player = new Player(game, () => {
    const b = app.view?.effects.memoryBridge;
    return b && app.view.effects.bridgeOut ? [[b.x0, b.y - 0.14, b.z, b.x1 + 1, b.y + 0.03, b.z + 1]] : [];
  });

  const app = {
    game,
    player,
    active: progress.sandbox ? null : progress.active,
    tool: 'place',
    selected: 'wire',
    dir: 1,
    inspect: false,
    folded: false,
    results: {},
    testing: null,
    learned: new Set(),
    radioMessage: null,
    hoverPoint: null,
    lockFailed: false,
    noSave: false,
    canSave: saveProgress(store, progress),
  };
  const panel = $('#panel');
  const root = $('#app');

  try {
    app.view = new View($('#view'), game, player);
  } catch (err) {
    document.body.replaceChildren(h('p', { style: 'color:#fff;padding:24px;font:18px sans-serif' }, 'Peramban ini tidak bisa menampilkan grafis 3D (WebGL). Coba peramban lain atau perbarui peramban.'));
    throw err;
  }
  const { view } = app;
  app.audio = new Audio(progress.settings);
  app.minimap = new Minimap(game);
  app.modals = new Modals($('#modal'), app);

  // ---------- simpan ----------
  app.save = () => {
    if (app.noSave) return;
    progress.player = { x: player.x, y: player.y, z: player.z, yaw: player.yaw };
    progress.time = game.time;
    saveProgress(store, progress);
  };
  addEventListener('pagehide', app.save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) app.save(); });

  // ---------- pesan ----------
  let toastTimer;
  app.toast = (text, ms = 2600) => {
    const el = $('#toast');
    el.textContent = text;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), ms);
  };

  // ---------- bilah komponen ----------
  const quest = () => (app.active ? questById(app.active) : null);
  app.items = () => {
    const q = quest();
    const sandboxAll = [...SANDBOX_ITEMS, ...(progress.level === 'SMA' ? SMA_ITEMS : [])];
    if (view.mode === 'build' && q) {
      if (sandboxUnlocked(progress) && progress.done[q.id]) return sandboxAll;
      return paletteFor(q, progress.level);
    }
    if (!q) return sandboxUnlocked(progress) ? [...sandboxAll, ...BLOCK_ITEMS] : BLOCK_ITEMS;
    return [...paletteFor(q, progress.level), ...BLOCK_ITEMS];
  };

  const nameOf = (item) => (item.startsWith('block:') ? BLOCK_NAMES[item.slice(6)] : COMPONENTS[item].name);

  function renderHotbar() {
    const items = app.items();
    if (items.length && !items.includes(app.selected)) app.selected = items.includes('wire') ? 'wire' : items[0];
    $('#tools').replaceChildren(...[['place', 'Pasang'], ['remove', 'Cabut'], ['rotate', 'Putar'], ['use', 'Pakai']].map(([id, label]) =>
      h('button', { type: 'button', role: 'radio', 'data-tool': id, 'aria-checked': String(app.tool === id), onclick: () => { app.tool = id; renderHotbar(); } }, label)));
    const box = $('#items');
    const scroll = box.scrollLeft;
    box.replaceChildren(...items.map((item, i) => {
      const icon = document.createElement('canvas');
      drawIcon(icon, item, view.terrain.atlas.canvas, item.startsWith('block:') ? view.terrain.atlas.uv[BLOCK_TILES[item.slice(6)][1]] : null);
      return h('button', {
        type: 'button', class: 'item', role: 'radio', 'data-item': item, 'aria-checked': String(app.selected === item),
        title: `${nameOf(item)}${i < 9 ? ` (tombol ${i + 1})` : ''}`,
        onclick: () => app.select(item),
      }, icon, h('span', {}, nameOf(item)));
    }));
    box.scrollLeft = scroll;
    const dirBtn = $('#btn-dir');
    dirBtn.firstElementChild.textContent = view.mode === 'build' ? ARROWS[app.dir] : 'pandang';
  }

  app.select = (item) => {
    app.selected = item;
    app.tool = 'place';
    if (item === 'wire') app.learned.add('wire');
    renderHotbar();
    app.refresh();
  };
  app.selectIndex = (i) => { const item = app.items()[i]; if (item) app.select(item); };
  app.cycle = (step) => {
    const items = app.items();
    app.select(items[(items.indexOf(app.selected) + step + items.length) % items.length]);
  };

  // ---------- panel ----------
  app.refresh = () => {
    renderPanel(panel, app);
    updateLive(panel, app);
    $('#btn-view').textContent = view.mode === 'build' ? 'Jelajah' : 'Meja rakit';
    $('#btn-inspect').setAttribute('aria-pressed', String(app.inspect));
    $('#btn-pause').setAttribute('aria-pressed', String(game.paused));
    $('#btn-pause').textContent = game.paused ? 'Lanjutkan' : 'Jeda';
  };
  app.toggleFold = () => { app.folded = !app.folded; app.refresh(); };

  // ---------- navigasi ----------
  const applyMode = () => {
    root.dataset.mode = view.mode;
    renderHotbar();
    app.refresh();
  };

  const ghosts = () => {
    const q = quest();
    const level = q ? progress.stats[q.id]?.hint || 0 : 0;
    view.showGhosts(q?.id, level >= 3 ? q.ghost : 0);
  };

  app.setActive = (id) => {
    app.active = id;
    app.radioMessage = null;
    progress.sandbox = !id;
    if (id) progress.active = id;
    view.markerQuest = id && !progress.done[id] ? id : null;
    ghosts();
    renderHotbar();
    app.refresh();
    app.save();
  };

  app.teleport = (id) => {
    const b = questById(id).board;
    player.teleport({ x: b.x + b.w / 2, y: COMP_Y + 0.05, z: b.z + b.h + 0.7, yaw: 0 });
    player.pitch = b.h > 9 ? -0.3 : -0.42;
    view.robot.group.position.set(player.x + 1, player.y + 1.8, player.z - 2);
  };

  app.releasePointer = () => {
    if (document.pointerLockElement) document.exitPointerLock();
    app.input?.clear();
  };

  app.goTo = (id) => {
    if (app.testing) app.skipTest();
    view.setWalk();
    app.teleport(id);
    app.setActive(id);
    applyMode();
    panel.scrollTop = 0;
  };

  app.toggleView = () => {
    app.releasePointer();
    if (view.mode === 'build') {
      view.setWalk();
      applyMode();
      return;
    }
    const q = quest();
    if (q && !isUnlocked(progress, q.id)) return app.toast('Meja ini belum terbuka.');
    if (!q && !sandboxUnlocked(progress)) return app.toast('Pilih sebuah misi dulu lewat tombol Misi.');
    if (q) {
      const b = q.board;
      const near = player.x > b.x - 3 && player.x < b.x + b.w + 3 && player.z > b.z - 3 && player.z < b.z + b.h + 3;
      if (!near) app.teleport(q.id);
      app.learned.add('build');
    }
    view.setBuild(q ? q.id : 'free');
    applyMode();
  };

  app.openMissions = () => app.modals.missions();
  app.openReport = () => app.modals.report();
  app.openSandbox = () => {
    view.setWalk();
    app.setActive(null);
    applyMode();
    app.toast('Mode bebas: semua komponen, pasang di mana saja.');
  };

  // ---------- pengaturan ----------
  app.setLevel = (v) => { progress.level = v; app.results = {}; renderHotbar(); app.refresh(); app.save(); };
  app.setSetting = (k, v) => { progress.settings[k] = v; app.audio.apply(); app.save(); };
  app.setLite = (v) => { progress.settings.lite = v; view.applyQuality(); app.save(); };
  app.setTeacher = (v) => {
    progress.teacher = v;
    if (v) progress.teacherUsed = true;
    renderHotbar();
    app.refresh();
    app.save();
  };
  app.setTime = (t) => { game.time = t; app.toast(isDaytime(t) ? 'Matahari sudah terbit.' : 'Malam turun di hutan.'); };
  app.respawn = () => { player.teleport(game.respawnPoint()); view.setWalk(); applyMode(); };
  app.restoreWorld = () => { game.resetWorld(); app.toast('Balok dunia dipulihkan.'); app.save(); };
  app.eraseProgress = () => {
    app.noSave = true;
    try { store?.removeItem(SAVE_KEY); } catch { /* tidak apa-apa */ }
    location.reload();
  };

  // ---------- simulasi ----------
  app.toggleInspect = () => { app.inspect = !app.inspect; app.refresh(); };
  app.togglePause = () => {
    game.paused = !game.paused;
    app.refresh();
    app.toast(game.paused ? 'Simulasi dijeda. Tekan "1 langkah" untuk maju pelan-pelan.' : 'Simulasi berjalan lagi.');
  };
  app.step = () => {
    if (!game.paused) game.paused = true;
    game.tick();
    app.refresh();
    app.toast(`Langkah ke-${game.tickCount}: ${game.changed.size} komponen berubah.`, 1400);
  };
  app.undo = () => { if (!app.testing) game.undo(); };
  app.resetBoard = () => {
    if (app.testing || !app.active) return;
    game.resetBoard(app.active);
    delete app.results[app.active];
    app.refresh();
    app.toast('Meja dikembalikan ke awal. "Urungkan" membatalkannya.');
  };
  app.clearFree = () => { game.resetBoard('free'); app.toast('Sirkuit bebas dibersihkan.'); };

  // ---------- pengujian ----------
  const wait = async (ms) => {
    const end = performance.now() + ms;
    while (performance.now() < end && !app.testing?.skip) await new Promise((r) => setTimeout(r, 30));
  };
  app.skipTest = () => { if (app.testing) app.testing.skip = true; };

  app.runCheck = async () => {
    const q = quest();
    if (!q || app.testing || q.kind === 'radio') return;
    if (!isUnlocked(progress, q.id)) return app.toast('Meja ini belum terbuka.');
    app.audio.start();
    app.learned.add('test');
    delete app.results[q.id];
    for (const c of game.board(q.id).cells.values()) delete c.force;
    const result = game.check(q.id);
    const testing = (app.testing = { id: q.id, shown: 0, result, skip: false });
    const wasPaused = game.paused;
    game.paused = false;
    if (view.mode === 'walk') app.toggleView();
    else app.refresh();
    panel.scrollTop = 0;
    const sim = game.board(q.id).sim;

    if (q.kind === 'truth' || q.kind === 'sequence') {
      const speed = result.rows.length > 8 ? 330 : 700;
      for (let i = 0; i < result.rows.length && !testing.skip; i++) {
        game.setOverrides(q.id, Object.fromEntries(q.inputs.map((n, k) => [n, result.rows[i].in[k]])));
        if (q.kind === 'truth') sim.reset();
        sim.settle(game.ext(q.id));
        testing.shown = i + 1;
        app.refresh();
        panel.querySelector(`tr[data-row="${i}"]`)?.scrollIntoView({ block: 'nearest' });
        app.audio.play('row');
        await wait(speed);
      }
    } else if (q.kind === 'sorter') {
      game.belt.items = [];
      game.beltClock = 0;
      game.beltIndex = 0;
      game.setOverrides(q.id, { S: 1 });
      testing.fast = 3;
      await wait(6500);
    } else {
      game.setOverrides(q.id, { S: 1 });
      await wait(2600);
      game.setOverrides(q.id, { S: 0 });
      await wait(900);
    }

    game.setOverrides(q.id, null);
    app.testing = null;
    game.paused = wasPaused;
    app.results[q.id] = result;
    if (result.pass) {
      game.award(q.id, result.stars, result.used);
      app.audio.play('ok');
      view.showGhosts(null, 0);
    } else app.audio.play('no');
    app.save();
    app.folded = false;
    app.refresh();
    panel.scrollTop = 0;
  };

  app.forceRow = (id, i) => {
    if (app.testing) return;
    const q = questById(id);
    const inputs = q.kind === 'truth'
      ? Object.fromEntries(q.inputs.map((n, k) => [n, (i >> (q.inputs.length - 1 - k)) & 1]))
      : Object.fromEntries(q.inputs.map((n) => [n, q.steps[i].in[n] || 0]));
    game.setOverrides(id, inputs);
    app.refresh();
    app.toast(`Dipasang: ${q.inputs.map((n) => `${n} = ${inputs[n]}`).join(', ')}`);
  };
  app.releaseForced = () => {
    const q = quest();
    if (!q) return;
    game.setOverrides(q.id, null);
    for (const c of game.board(q.id).cells.values()) delete c.force;
    app.refresh();
  };

  app.hint = () => {
    const q = quest();
    if (!q || !isUnlocked(progress, q.id)) return;
    const stats = recordStats(progress, q.id);
    stats.hint = Math.min(3, stats.hint + 1);
    app.folded = false;
    ghosts();
    app.refresh();
    app.save();
    panel.querySelector('.petunjuk:last-of-type')?.scrollIntoView({ block: 'nearest' });
  };

  app.lockRadio = () => {
    const r = game.radioLock();
    app.radioMessage = r.pass
      ? { pass: true, text: r.finished ? 'Ketiga siaran tertangkap!' : `Siaran ${r.target} tertangkap. Lanjut ke berikutnya.` }
      : { pass: false, text: `Tuasmu bernilai ${r.got}, padahal yang diminta ${r.target}. ${r.got < r.target ? `Masih kurang ${r.target - r.got}.` : `Kelebihan ${r.got - r.target}.`}` };
    app.audio.play(r.pass ? 'ok' : 'no');
    app.refresh();
    app.save();
  };

  // ---------- aksi pada petak ----------
  const facing = () => {
    const fx = -Math.sin(player.yaw);
    const fz = -Math.cos(player.yaw);
    return Math.abs(fx) > Math.abs(fz) ? (fx > 0 ? 1 : 3) : fz > 0 ? 2 : 0;
  };
  const placeDir = () => (view.mode === 'build' ? app.dir : facing());

  function act(target, kind) {
    if (app.testing || !target) return;
    let op = kind === 'main' ? app.tool : kind;
    const { comp } = target;
    if (op === 'remove') {
      if (comp) game.removeComponent(target.x, target.y, target.z);
      else if (view.mode === 'walk' && target.block) game.removeBlock(target.block.x, target.block.y, target.block.z);
    } else if (op === 'rotate') {
      if (comp) game.rotateComponent(target.x, target.y, target.z);
      else app.rotateDir();
    } else if (op === 'use') {
      if (comp && !game.useComponent(target.x, target.y, target.z)) app.toast(`${COMPONENTS[comp.comp.t].name} tidak punya tombol untuk dipakai.`);
    } else if (op === 'place') {
      if (comp) {
        const t = comp.comp.t;
        if (INTERACTIVE.includes(t)) game.useComponent(target.x, target.y, target.z);
        else if (!comp.comp.locked && (COMPONENTS[t].kind === 'gate' || t === 'conveyor')) game.rotateComponent(target.x, target.y, target.z);
        else app.toast(describe(game, comp));
      } else if (target.place) {
        const { x, y, z } = target.place;
        if (app.selected.startsWith('block:')) game.placeBlock(x, y, z, Number(app.selected.slice(6)));
        else game.placeComponent(x, y, z, app.selected, placeDir());
      }
    }
    app.refresh();
  }

  const centerTarget = () => (view.mode === 'walk' ? view.pick(view.width / 2, view.height / 2) : app.hoverPoint ? view.pick(app.hoverPoint.x, app.hoverPoint.y) : null);
  app.actAt = (p, kind) => act(view.pick(p.x, p.y), kind);
  app.actAtCenter = (kind) => act(centerTarget(), kind);
  app.keyAction = (op) => {
    const target = centerTarget();
    if (op === 'rotate' && !target?.comp) return app.rotateDir();
    act(target, op);
  };
  app.rotateDir = () => { app.dir = (app.dir + 1) % 4; renderHotbar(); };

  // seret untuk menggelar kabel, selalu melalui petak yang bersisian
  app.paint = (state, target) => {
    if (!target || app.testing) return;
    let placed = false;
    const put = (x, z) => {
      if (!game.compAt(x, COMP_Y, z) && game.questAt(x, z)) placed = game.placeComponent(x, COMP_Y, z, 'wire', app.dir) || placed;
    };
    if (!state.started) { put(state.x, state.z); state.started = true; }
    let guard = 0;
    while ((state.x !== target.x || state.z !== target.z) && guard++ < 40) {
      const dx = target.x - state.x;
      const dz = target.z - state.z;
      if (Math.abs(dx) >= Math.abs(dz)) state.x += Math.sign(dx);
      else state.z += Math.sign(dz);
      put(state.x, state.z);
    }
    if (placed) app.refresh();
  };

  app.useTouch = () => { if ($('#touch').hidden) $('#touch').hidden = false; };
  if (matchMedia('(pointer: coarse)').matches) app.useTouch();

  app.begin = () => {
    app.audio.start();
    app.modals.close();
    if (!progress.intro) {
      progress.intro = true;
      app.goTo('m1');
      app.toast('Selamat datang! Ikuti latihan singkat di kartu misi.', 3500);
    } else app.refresh();
    app.save();
  };

  // ---------- peristiwa permainan ----------
  game.on((type, data) => {
    if (type === 'sound') app.audio.play(data);
    else if (type === 'refused') app.toast(data);
    else if (type === 'cells') {
      view.syncBoard(data.board);
      if (data.board === app.active) delete app.results[data.board];
      ghosts();
    } else if (type === 'block') { view.onBlock(data); app.minimap.redraw(); }
    else if (type === 'world') { view.onWorld(); app.minimap.redraw(); }
    else if (type === 'used') {
      if (data.comp.t === 'lever') app.learned.add('lever');
      if (data.comp.force !== undefined) app.toast(`Sensor dipaksa bernilai ${data.comp.force}. Pakai lagi untuk mengubah.`);
      else if (['light', 'water', 'shape', 'color'].includes(data.comp.t)) app.toast('Sensor kembali membaca dunia.');
      else if (data.comp.t === 'delay') app.toast(`Penunda: ${data.comp.k} langkah.`, 1400);
    } else if (type === 'completed') {
      if (data.id === app.active) view.markerQuest = null;
      if (data.firstTime && MISSIONS.every((m) => progress.done[m.id]) && data.id.startsWith('m')) app.toast('Semua misi selesai. Stasiun Rimba menyala!', 5000);
      app.save();
    }
  });

  // ---------- tombol ----------
  $('#btn-missions').onclick = () => app.modals.missions();
  $('#btn-view').onclick = () => app.toggleView();
  $('#btn-inspect').onclick = () => app.toggleInspect();
  $('#btn-pause').onclick = () => app.togglePause();
  $('#btn-step').onclick = () => app.step();
  $('#btn-menu').onclick = () => app.modals.menu();
  $('#btn-undo').onclick = () => { app.undo(); app.refresh(); };
  $('#btn-dir').onclick = () => app.rotateDir();
  $('#minimap').onclick = () => app.modals.map();
  // tombol tidak menahan fokus setelah diklik, supaya spasi tetap berarti lompat
  addEventListener('pointerup', (e) => { if (e.target.closest?.('#topbar button, #hotbar button')) e.target.closest('button').blur(); });

  app.input = setupInput(app);
  new ResizeObserver(() => view.resize()).observe($('#view'));
  addEventListener('resize', () => view.resize());

  view.markerQuest = app.active && !progress.done[app.active] ? app.active : null;
  ghosts();
  applyMode();
  app.modals.title();

  // ---------- putaran utama ----------
  let last = performance.now();
  let acc = 0;
  let slow = 0;
  let autosave = 0;
  let alarm = 0;
  let lastInfo = '';
  let lastPad = app.active;
  let spawnedAt = { x: player.x, z: player.z };
  const overlay = $('#overlay');
  const minimapEl = $('#minimap');

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    const time = now / 1000;
    const idle = app.modals.current !== null;
    const input = idle || view.mode === 'build' ? { forward: 0, strafe: 0, jump: false } : app.input.read();
    if (view.mode === 'build' && !idle) {
      const move = app.input.read();
      view.pan.x = Math.max(-14, Math.min(14, view.pan.x + move.strafe * dt * 8));
      view.pan.z = Math.max(-14, Math.min(14, view.pan.z - move.forward * dt * 8));
    }
    player.update(dt, input);
    if (app.modals.current !== 'title') {
      if (!game.paused) game.advanceTime(dt);
      acc += dt * (app.testing?.fast || 1);
      while (acc >= TICK_SECONDS) {
        acc -= TICK_SECONDS;
        if (!game.paused) game.tick();
      }
      if (game.paused) game.refresh();
    }

    // latihan dan pergantian meja saat berjalan
    if (view.mode === 'walk' && !idle) {
      if (Math.hypot(player.x - spawnedAt.x, player.z - spawnedAt.z) > 1.5 && (input.forward || input.strafe) && !app.learned.has('walk')) {
        app.learned.add('walk');
        app.refresh();
      }
      const pad = game.questAt(Math.floor(player.x), Math.floor(player.z));
      if (pad && pad.id !== lastPad && isUnlocked(progress, pad.id) && !app.testing && Math.abs(player.y - COMP_Y) < 0.6 && (input.forward || input.strafe)) app.setActive(pad.id);
      lastPad = pad?.id ?? null;
    }

    const hover = !idle && !app.testing ? centerTarget() : null;
    const placing = app.tool === 'place' && !app.selected.startsWith('block:') && COMPONENTS[app.selected]?.kind === 'gate';
    view.setCursor(hover, placeDir(), placing);
    view.render(dt, time);
    drawInspect(overlay, view, game, app.inspect && app.modals.current === null, hover);

    slow += dt;
    if (slow > 0.12) {
      slow = 0;
      updateLive(panel, app);
      const day = isDaytime(game.time);
      const minutes = Math.floor(game.time * 24 * 60);
      $('#clock').textContent = `${day ? 'Siang' : 'Malam'} ${String(Math.floor(minutes / 60)).padStart(2, '0')}.${String(minutes % 60).padStart(2, '0')}`;
      app.audio.night = !day;
      if (view.mode === 'walk') {
        app.minimap.draw(minimapEl, player, app.active);
        const info = hover?.comp && app.inspect ? describe(game, hover.comp) : guideText();
        if (info !== lastInfo) { $('#guide').textContent = info; lastInfo = info; }
      }
    }
    alarm += dt;
    if (alarm > 0.55) {
      alarm = 0;
      if (game.value('m3', 'Y') && Math.hypot(player.x - 39, player.z - 50) < 16 && !idle) app.audio.play('alarm');
    }
    autosave += dt;
    if (autosave > 4) { autosave = 0; if (app.modals.current !== 'title') app.save(); }
    requestAnimationFrame(frame);
  }

  function guideText() {
    const target = view.markerQuest;
    if (!target) return '';
    const b = questById(target).board;
    const dx = b.x + b.w / 2 - player.x;
    const dz = b.z + b.h / 2 - player.z;
    const dist = Math.round(Math.hypot(dx, dz));
    if (dist < 7) return `${questById(target).title}: meja rakit ada di sini.`;
    const angle = Math.atan2(dx, -dz) + player.yaw;
    const turn = Math.round((((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8;
    const words = ['di depan', 'di depan kanan', 'di kanan', 'di belakang kanan', 'di belakang', 'di belakang kiri', 'di kiri', 'di depan kiri'];
    return `${questById(target).title}: ${dist} balok ${words[turn]}.`;
  }

  window.__rimba = app;
  requestAnimationFrame(frame);
}

start();
