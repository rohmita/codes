// Pembaca denah ASCII untuk solusi rujukan dan sirkuit bawaan.
// Token: . kosong, - kabel, + kabel silang, huruf+arah untuk gerbang (A> O^ Xv N<), T>8 penunda, C>4 clock, M> memori SR, Md> memori D.
const DIRS = { '^': 0, '>': 1, v: 2, '<': 3 };
const TYPES = { A: 'and', O: 'or', N: 'not', X: 'xor', D: 'nand', R: 'nor', T: 'delay', C: 'clock', M: 'memory' };
const SIMPLE = { '-': 'wire', '+': 'cross', G: 'source', L: 'lever' };

export function parseLayout(rows) {
  const cells = [];
  rows.forEach((row, z) => {
    row.trim().split(/\s+/).forEach((tok, x) => {
      if (tok === '.') return;
      if (SIMPLE[tok]) return cells.push({ x, z, t: SIMPLE[tok], d: 1 });
      const m = tok.match(/^([AONXDRTCM])(d?)([\^>v<])(\d*)$/);
      if (!m) throw new Error(`token denah tidak dikenal: "${tok}" di (${x},${z})`);
      const c = { x, z, t: TYPES[m[1]], d: DIRS[m[3]] };
      if (m[2]) c.m = 'd';
      if (m[4]) c.k = Number(m[4]);
      cells.push(c);
    });
  });
  return cells;
}
