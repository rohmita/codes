// HUD, minimap, full map, dialogs and menus (DOM overlay).
import { edges, nodes, DISTRICTS, blockRect, PLACES, BOUNDS, ROUNDABOUT, HALTES } from './mapdata.js';
import { nearestNode, route } from './police.js';
import { rupiah, dist2d } from './util.js';

const $ = (id) => document.getElementById(id);

const COLORS = {
  ruko: '#c9a27a', oldtown: '#e8d9b5', square: '#d9c7a0', kampung: '#d98e68', chinatown: '#c8625a', monas: '#6f9a57', mosque: '#ded8c8',
  market: '#b59f6a', cathedral: '#cbb6a6', cbd: '#8fa9bd', mall: '#9aa0c2', hotel: '#9aa0c2', home: '#e0a05a', stadium: '#b9c4b0', park: '#7fae66',
};

// World -> map image at 1 px per metre.
const MX = 640, MZ = 700, W = 1280, H = 1500;

function paintMap() {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#3d4a3c';
  g.fillRect(0, 0, W, H);
  g.translate(MX, MZ);
  g.fillStyle = '#3b7896';
  g.fillRect(-MX, -MZ, W, MZ - 601);
  g.fillRect(496, -601, 44, 1400);
  g.fillStyle = '#d8cdb4';
  g.fillRect(-494, -601, 988, 34);
  for (let j = 0; j < DISTRICTS.length; j++) {
    for (let i = 0; i < DISTRICTS[j].length; i++) {
      const r = blockRect(i, j);
      g.fillStyle = COLORS[DISTRICTS[j][i]];
      g.fillRect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0);
    }
  }
  g.fillStyle = COLORS.monas;
  g.fillRect(-153, -233, 306, 306);
  g.fillStyle = COLORS.square;
  g.fillRect(-153, -553, 306, 146);
  g.fillStyle = COLORS.stadium;
  g.fillRect(-313, 567, 296, 146);
  g.strokeStyle = '#f7f3e8';
  g.lineCap = 'square';
  for (const e of edges) {
    const a = nodes[e.a], b = nodes[e.b];
    g.lineWidth = e.width;
    g.beginPath();
    g.moveTo(a.x, a.z);
    g.lineTo(b.x, b.z);
    g.stroke();
  }
  g.fillStyle = '#f7f3e8';
  g.beginPath();
  g.arc(ROUNDABOUT.x, ROUNDABOUT.z, 37, 0, 7);
  g.fill();
  g.fillStyle = '#4f86a0';
  g.beginPath();
  g.arc(ROUNDABOUT.x, ROUNDABOUT.z, 16, 0, 7);
  g.fill();
  g.fillStyle = '#e8b339';
  g.fillRect(-20, -100, 40, 40);
  g.fillStyle = '#b9b2a2';
  g.fillRect(-495, 396, 990, 8);
  return c;
}

const LABELS = [
  ['MONAS', 0, -130], ['KOTA TUA', 0, -505], ['GLODOK', -160, -350], ['ISTIQLAL', 248, -160], ['KATEDRAL', 240, 0], ['PASAR', -400, 0],
  ['BUNDARAN HI', 0, 205], ['GELORA', -165, 640], ['SUNDA KELAPA', -80, -625], ['KAMPUNG MELATI', 400, 170], ['RUMAH', -240, 500], ['SUDIRMAN', 0, 505],
];

export class UI {
  constructor(game) {
    this.game = game;
    this.map = paintMap();
    this.mini = $('minimap').getContext('2d');
    this.big_ = $('bigmap').getContext('2d');
    this.dialogOpen = false;
    this.lines = [];
    this.path = null;
    this.pathTimer = 0;
    this.toastTimer = 0;
    this.bigTimer = 0;
    this.hintTimer = 0;
    this.last = {};
    $('dialog').addEventListener('click', () => this.advance());
    $('bigmap').addEventListener('click', (e) => {
      const r = e.target.getBoundingClientRect();
      const v = this.view;
      const x = ((e.clientX - r.left) * (e.target.width / r.width) - v.ox) / v.s - MX;
      const z = ((e.clientY - r.top) * (e.target.height / r.height) - v.oy) / v.s - MZ;
      game.setWaypoint(x, z);
      this.drawBigMap();
    });
  }

  set(id, value, prop = 'textContent') {
    const key = id + prop;
    if (this.last[key] === value) return;
    this.last[key] = value;
    $(id)[prop] = value;
  }
  show(id, on) {
    $(id).classList.toggle('hidden', !on);
  }

  objective(text, seconds = null) {
    this.show('objective', !!text);
    if (!text) return;
    this.set('objective-text', text);
    this.set('objective-timer', seconds === null ? '' : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`);
  }

  meter(label, value, color = '#f97316') {
    this.show('meter', !!label);
    if (!label) return;
    this.set('meter-label', label);
    const f = $('meter-fill');
    f.style.width = Math.max(0, Math.min(1, value)) * 100 + '%';
    f.style.background = color;
  }

  toast(text) {
    this.set('toast', text);
    this.show('toast', true);
    this.toastTimer = 4;
  }
  big(text) {
    this.set('big', text);
    this.show('big', true);
    this.bigTimer = text.length > 8 ? 3.5 : 1.4;
  }
  hint(text) {
    this.set('hint', text);
    this.show('hint', true);
    this.hintTimer = 11;
  }

  dialog(lines) {
    this.lines = [...lines];
    this.dialogOpen = true;
    this.show('dialog', true);
    this.advance(true);
  }
  advance(first = false) {
    if (!this.dialogOpen) return;
    if (!first) this.game.audio.blip();
    const l = this.lines.shift();
    if (!l) return this.closeDialog();
    $('dialog-who').textContent = l.who;
    $('dialog-text').textContent = l.text;
    this.auto = 3.5 + l.text.length * 0.07;
  }
  closeDialog() {
    this.dialogOpen = false;
    this.show('dialog', false);
  }

  prompt(text) {
    this.show('prompt', !!text);
    if (text) this.set('prompt-text', text);
  }

  menu(title, items) {
    $('menu-title').textContent = title;
    const list = $('menu-list');
    list.textContent = '';
    for (const [label, fn] of [...items, ['Tutup', () => {}]]) {
      const b = document.createElement('button');
      b.textContent = label;
      b.onclick = () => {
        this.show('menu', false);
        this.game.paused = false;
        fn();
      };
      list.appendChild(b);
    }
    this.show('menu', true);
    this.game.paused = true;
    this.game.releasePointer();
  }

  fade(fn) {
    const f = $('fade');
    f.style.opacity = 1;
    setTimeout(() => {
      fn();
      f.style.opacity = 0;
    }, 280);
  }

  updatePath(dt) {
    if ((this.pathTimer -= dt) > 0) return;
    this.pathTimer = 0.6;
    const t = this.game.target ?? this.game.waypoint;
    if (!t) return (this.path = null);
    const p = this.game.player.pos;
    if (dist2d(p.x, p.z, t.x, t.z) < 90) return (this.path = [p, t]);
    const nodesPath = route(nearestNode(p.x, p.z), nearestNode(t.x, t.z));
    this.path = [p, ...nodesPath, t];
  }

  drawMarks(g, scale) {
    const game = this.game;
    const dot = (x, z, color, r, label) => {
      g.fillStyle = color;
      g.strokeStyle = '#1b1410';
      g.lineWidth = 2 / scale;
      g.beginPath();
      g.arc(x, z, r / scale, 0, 7);
      g.fill();
      g.stroke();
      if (label) {
        g.fillStyle = '#1b1410';
        g.font = `800 ${(r * 1.25) / scale}px "Plus Jakarta Sans", sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(label, x, z);
      }
    };
    if (this.path) {
      g.strokeStyle = '#ff2e88';
      g.lineWidth = 5 / scale;
      g.lineJoin = 'round';
      g.lineCap = 'round';
      g.beginPath();
      this.path.forEach((p, i) => (i ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z)));
      g.stroke();
    }
    for (const c of game.cards) if (!c.taken) dot(c.x, c.z, '#ffe066', 4);
    for (const s of game.starts) dot(s.def.at.x, s.def.at.z, s.def.hero === 'sari' ? '#ff8fab' : '#7ae582', 9, s.def.hero === 'sari' ? 'S' : 'R');
    for (const u of game.police.units) dot(u.v.pos.x, u.v.pos.z, '#3b82f6', 6);
    const t = game.target ?? game.waypoint;
    if (t) dot(t.x, t.z, '#ff2e88', 8);
  }

  drawMini() {
    const g = this.mini, game = this.game;
    const size = g.canvas.width;
    const p = game.player.pos;
    const scale = 1.55 - (game.player.mode === 'vehicle' ? Math.min(0.6, game.player.vehicle.speed / 55) : 0);
    g.save();
    g.clearRect(0, 0, size, size);
    g.translate(size / 2, size * 0.62);
    g.rotate(game.rig.yaw + Math.PI);
    g.scale(scale, scale);
    g.translate(-p.x, -p.z);
    g.drawImage(this.map, -MX, -MZ);
    this.drawMarks(g, scale);
    g.restore();
    g.save();
    g.translate(size / 2, size * 0.62);
    g.rotate(game.rig.yaw - game.player.heading);
    g.fillStyle = '#ffffff';
    g.strokeStyle = '#1b1410';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, -13);
    g.lineTo(9, 10);
    g.lineTo(0, 5);
    g.lineTo(-9, 10);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  }

  drawBigMap() {
    const cv = $('bigmap'), g = this.big_;
    const r = cv.getBoundingClientRect();
    cv.width = r.width * 1.5;
    cv.height = r.height * 1.5;
    const s = Math.min(cv.width / W, cv.height / H) * 1.04;
    const v = (this.view = { s, ox: (cv.width - W * s) / 2, oy: (cv.height - H * s) / 2 });
    g.save();
    g.translate(v.ox, v.oy);
    g.scale(s, s);
    g.drawImage(this.map, 0, 0);
    g.translate(MX, MZ);
    this.drawMarks(g, s);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `800 ${13 / s}px "Plus Jakarta Sans", sans-serif`;
    g.lineWidth = 3.5 / s;
    g.strokeStyle = 'rgba(27,20,16,.85)';
    g.fillStyle = '#fff8e7';
    for (const [name, x, z] of LABELS) {
      g.strokeText(name, x, z);
      g.fillText(name, x, z);
    }
    const p = this.game.player;
    g.translate(p.pos.x, p.pos.z);
    g.rotate(-p.heading + Math.PI);
    g.fillStyle = '#fff';
    g.lineWidth = 2 / s;
    g.beginPath();
    g.moveTo(0, -11 / s);
    g.lineTo(8 / s, 9 / s);
    g.lineTo(-8 / s, 9 / s);
    g.closePath();
    g.stroke();
    g.fill();
    g.restore();
  }

  update(dt) {
    const game = this.game, p = game.player;
    if (this.toastTimer > 0 && (this.toastTimer -= dt) <= 0) this.show('toast', false);
    if (this.bigTimer > 0 && (this.bigTimer -= dt) <= 0) this.show('big', false);
    if (this.hintTimer > 0 && (this.hintTimer -= dt) <= 0) this.show('hint', false);
    if (this.dialogOpen && (this.auto -= dt) <= 0) this.advance();
    this.set('money', rupiah(game.money));
    const h = Math.floor(game.env.hour), m = Math.floor((game.env.hour % 1) * 60);
    this.set('clock', `${String(h).padStart(2, '0')}:${String(m - (m % 5)).padStart(2, '0')}${game.env.rain > 0.3 ? ' · hujan' : ''}`);
    this.set('hero', p.hero === 'raka' ? 'Raka' : 'Sari');
    const lv = game.police.level;
    this.show('heat', lv > 0);
    if (lv) this.set('heat', '🚨'.repeat(lv));
    $('health').style.width = p.health * 100 + '%';
    $('stamina').style.width = p.stamina * 100 + '%';
    const v = p.vehicle;
    this.show('speedo', !!v);
    if (v) {
      this.set('speed', String(Math.round(Math.abs(v.forwardSpeed) * 3.6)));
      this.set('vehicle-name', v.spec.name);
    }
    // Place name under the minimap.
    let best = 'Jakarta', bd = 120;
    for (const pl of Object.values(PLACES)) {
      const d = dist2d(p.pos.x, p.pos.z, pl.x, pl.z);
      if (d < bd) (bd = d), (best = pl.name);
    }
    for (const hl of HALTES) if (dist2d(p.pos.x, p.pos.z, hl.px, hl.pz) < 14) best = hl.name;
    if (p.pos.x > BOUNDS.x1 - 180 && p.pos.z > 80 && p.pos.z < 400) best = 'Kampung Melati';
    this.set('place', best);
    this.updatePath(dt);
    this.drawMini();
  }
}
