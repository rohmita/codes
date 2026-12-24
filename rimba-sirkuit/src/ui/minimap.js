import { SX, SY, SZ, B, idx } from '../logic/worldgen.js';
import { ALL_QUESTS } from '../logic/missions.js';
import { isUnlocked } from '../logic/progress.js';

const COLORS = {
  [B.grass]: [86, 156, 90], [B.dirt]: [138, 95, 69], [B.stone]: [127, 143, 146], [B.sand]: [216, 192, 138], [B.water]: [53, 166, 196],
  [B.trunk]: [110, 74, 55], [B.leaf]: [36, 92, 67], [B.leaf2]: [60, 112, 52], [B.plank]: [185, 138, 87], [B.bench]: [47, 79, 76],
  [B.rim]: [196, 142, 92], [B.wall]: [227, 230, 218], [B.glass]: [170, 220, 228], [B.roof]: [155, 79, 63], [B.path]: [185, 162, 124],
  [B.bamboo]: [157, 180, 78], [B.metal]: [214, 90, 69], [B.fern]: [70, 140, 80], [B.flower]: [220, 130, 90],
};

export class Minimap {
  constructor(game) {
    this.game = game;
    this.base = document.createElement('canvas');
    this.base.width = SX;
    this.base.height = SZ;
    this.redraw();
  }

  redraw() {
    const g = this.base.getContext('2d');
    const img = g.createImageData(SX, SZ);
    const d = this.game.world.data;
    for (let z = 0; z < SZ; z++) for (let x = 0; x < SX; x++) {
      let y = SY - 1;
      while (y > 0 && !d[idx(x, y, z)]) y--;
      const c = COLORS[d[idx(x, y, z)]] || [20, 30, 30];
      const shade = 0.82 + Math.min(y, 12) * 0.03;
      const o = (x + z * SX) * 4;
      img.data[o] = c[0] * shade;
      img.data[o + 1] = c[1] * shade;
      img.data[o + 2] = c[2] * shade;
      img.data[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }

  draw(canvas, player, active, big = false) {
    const g = canvas.getContext('2d');
    const s = canvas.width / SX;
    g.imageSmoothingEnabled = false;
    g.drawImage(this.base, 0, 0, canvas.width, canvas.height);
    const p = this.game.progress;
    for (const q of ALL_QUESTS) {
      const b = q.board;
      const x = (b.x + b.w / 2) * s;
      const y = (b.z + b.h / 2) * s;
      const open = isUnlocked(p, q.id);
      const r = q.id === active ? 3.4 * s : 2 * s;
      g.fillStyle = q.id === active ? '#f2a900' : p.done[q.id] ? '#7ee2a0' : open ? '#ffffff' : '#7c8b86';
      g.strokeStyle = '#0f2e2a';
      g.lineWidth = Math.max(1, s * 0.6);
      g.beginPath();
      if (q.id === active) {
        g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath();
      } else g.arc(x, y, r, 0, 6.29);
      g.fill();
      g.stroke();
      if (big) {
        const label = q.num ? String(q.num) : q.title;
        g.font = `700 ${q.num ? 16 : 12}px "Chakra Petch", sans-serif`;
        g.textAlign = 'center';
        g.lineWidth = 4;
        g.strokeText(label, x, y - r - 4);
        g.fillStyle = '#fff';
        g.fillText(label, x, y - r - 4);
      }
    }
    g.save();
    g.translate(player.x * s, player.z * s);
    g.rotate(-player.yaw);
    g.fillStyle = '#ff5a46';
    g.strokeStyle = '#fff';
    g.lineWidth = Math.max(1, s * 0.5);
    g.beginPath();
    g.moveTo(0, -3.4 * s); g.lineTo(2.4 * s, 2.4 * s); g.lineTo(0, 1.2 * s); g.lineTo(-2.4 * s, 2.4 * s); g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  }
}
