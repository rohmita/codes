import { zipSync, strToU8 } from 'three/examples/jsm/libs/fflate.module.js';
export { strToU8 };
export const zip = files => zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, typeof v === 'string' ? strToU8(v) : v])), { level: 6 });

export function stl({ pos, idx }) {
  const n = idx.length / 3, buf = new ArrayBuffer(84 + n * 50), v = new DataView(buf);
  v.setUint32(80, n, true); let o = 84;
  for (let t = 0; t < n; t++) {
    const [a, b, c] = [0, 1, 2].map(k => { const i = idx[t * 3 + k] * 3; return [pos[i], pos[i + 1], pos[i + 2]]; });
    const u = b.map((x, i) => x - a[i]), w = c.map((x, i) => x - a[i]);
    let m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...m) || 1;
    for (const x of [...m.map(x => x / l), ...a, ...b, ...c]) { v.setFloat32(o, x, true); o += 4; }
    o += 2;
  }
  return new Uint8Array(buf);
}
export function obj(list) {
  let s = '# Wadah interlock (mm)\n', b = 1;
  for (const { name, mesh: { pos, idx } } of list) {
    s += `o ${name}\n`;
    for (let i = 0; i < pos.length; i += 3) s += `v ${pos[i].toFixed(4)} ${pos[i + 1].toFixed(4)} ${pos[i + 2].toFixed(4)}\n`;
    for (let i = 0; i < idx.length; i += 3) s += `f ${idx[i] + b} ${idx[i + 1] + b} ${idx[i + 2] + b}\n`;
    b += pos.length / 3;
  }
  return s;
}
// parts: [{name, mesh, color, items:[[x,y]]}]
export function threeMF(parts) {
  const f = x => +x.toFixed(4), esc = s => s.replace(/[<>&"]/g, '');
  let mats = '', objs = '', items = '';
  parts.forEach((p, i) => {
    mats += `<base name="${esc(p.name)}" displaycolor="${p.color}FF"/>`;
    const v = [], t = [], { pos, idx } = p.mesh;
    for (let k = 0; k < pos.length; k += 3) v.push(`<vertex x="${f(pos[k])}" y="${f(pos[k + 1])}" z="${f(pos[k + 2])}"/>`);
    for (let k = 0; k < idx.length; k += 3) t.push(`<triangle v1="${idx[k]}" v2="${idx[k + 1]}" v3="${idx[k + 2]}"/>`);
    objs += `<object id="${i + 2}" name="${esc(p.name)}" type="model" pid="1" pindex="${i}"><mesh><vertices>${v.join('')}</vertices><triangles>${t.join('')}</triangles></mesh></object>`;
    for (const [x, y] of p.items) items += `<item objectid="${i + 2}" transform="1 0 0 0 1 0 0 0 1 ${f(x)} ${f(y)} 0"/>`;
  });
  return zip({
    '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>',
    '_rels/.rels': '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>',
    '3D/3dmodel.model': `<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="id" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources><basematerials id="1">${mats}</basematerials>${objs}</resources><build>${items}</build></model>`,
  });
}
export function svg(out) {
  const all = [...out.full, ...out.cav].flat(), x0 = Math.min(...all.map(p => p[0])) - 2, x1 = Math.max(...all.map(p => p[0])) + 2, y0 = Math.min(...all.map(p => p[1])) - 2, y1 = Math.max(...all.map(p => p[1])) + 2;
  const d = ps => ps.map(p => 'M' + p.map(q => `${(q[0] - x0).toFixed(3)} ${(y1 - q[1]).toFixed(3)}`).join('L') + 'Z').join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${(x1 - x0).toFixed(2)}mm" height="${(y1 - y0).toFixed(2)}mm" viewBox="0 0 ${(x1 - x0).toFixed(3)} ${(y1 - y0).toFixed(3)}"><g fill="none" stroke="#000" stroke-width=".1"><path d="${d(out.full)}"/><path d="${d(out.cav)}"/></g></svg>`;
}
export const orient = (mesh, how) => { // posisi cetak
  const n = mesh.pos.length, pos = new Float32Array(n), min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i += 3) {
    const [x, y, z] = [mesh.pos[i], mesh.pos[i + 1], mesh.pos[i + 2]], p = how === 'flip' ? [x, -y, -z] : how === 'lay' ? [x, z, -y] : [x, y, z];
    for (let k = 0; k < 3; k++) { pos[i + k] = p[k]; min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]); }
  }
  const o = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, min[2]];
  for (let i = 0; i < n; i++) pos[i] -= o[i % 3];
  return { pos, idx: mesh.idx, vol: mesh.vol, size: max.map((v, k) => v - min[k]), o };
};
// Susun di meja cetak (rak sederhana). Hasil: posisi per keping + jumlah meja
export function packBeds(parts, bed, gap = 5) {
  const list = parts.flatMap((p, i) => Array.from({ length: p.qty }, () => ({ i, w: p.mesh.size[0] + gap, h: p.mesh.size[1] + gap }))).sort((a, b) => b.h - a.h || b.w - a.w);
  const items = parts.map(() => []); let b = 0, x = 0, y = 0, row = 0;
  for (const q of list) {
    if (x > 0 && x + q.w > bed[0] + gap) { x = 0; y += row; row = 0; }
    if (y > 0 && y + q.h > bed[1] + gap) { b++; x = y = row = 0; }
    items[q.i].push([b, x + q.w / 2 - gap / 2, y + q.h / 2 - gap / 2]); x += q.w; row = Math.max(row, q.h);
  }
  return { items, beds: b + 1 };
}
