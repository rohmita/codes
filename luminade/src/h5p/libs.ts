import { gunzipSync, strFromU8 } from 'fflate';
import type { Target } from '../types';

export interface Pack {
  sets: Record<Target, Record<string, Record<string, number>>>;
  bytes(i: number): Uint8Array;
}
let pack: Pack | null = null;

/** The official H5P libraries, gzipped, sit in this page as base64 and are unpacked on first use. */
export function getPack(): Pack {
  if (pack) return pack;
  const el = document.getElementById('h5p-libs');
  const b64 = el?.textContent?.trim();
  if (!b64) throw new Error('Library H5P tidak ada di halaman ini. Pakai luminade.html hasil build.');
  const bin = atob(b64), z = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) z[i] = bin.charCodeAt(i);
  const raw = gunzipSync(z);
  const n = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true);
  const idx = JSON.parse(strFromU8(raw.subarray(4, 4 + n)));
  const at: number[] = []; let p = 4 + n;
  for (const s of idx.sizes) { at.push(p); p += s; }
  return (pack = { sets: idx.sets, bytes: i => raw.subarray(at[i], at[i] + idx.sizes[i]) });
}

const cache = new Map<number, any>();
export class LibSet {
  p = getPack();
  constructor(public target: Target) {}
  dirs = () => this.p.sets[this.target];
  /** Folder name of a library's newest version in the set, "H5P.Blanks-1.14". */
  dir(name: string): string {
    const v = (d: string) => d.slice(d.lastIndexOf('-') + 1).split('.').map(Number);
    const c = Object.keys(this.dirs()).filter(d => d.slice(0, d.lastIndexOf('-')) === name)
      .sort((a, b) => v(b)[0] - v(a)[0] || v(b)[1] - v(a)[1]);
    if (!c.length) throw new Error('Library ' + name + ' tidak ada.');
    return c[0];
  }
  file(dir: string, path: string): Uint8Array | null {
    const i = this.dirs()[dir]?.[path];
    return i === undefined ? null : this.p.bytes(i);
  }
  text(dir: string, path: string) { const b = this.file(dir, path); return b ? strFromU8(b) : null; }
  json(dir: string, path: string): any {
    const i = this.dirs()[dir]?.[path];
    if (i === undefined) return null;
    if (!cache.has(i)) cache.set(i, JSON.parse(strFromU8(this.p.bytes(i)).replace(/^\ufeff/, '')));
    return cache.get(i);
  }
  semantics(dir: string): any[] { return this.json(dir, 'semantics.json') || []; }
  /** Every library needed, dependencies before dependants. `all` adds the editor's, which Moodle checks for. */
  closure(roots: string[], all: boolean): string[] {
    const out: string[] = [], seen = new Set<string>();
    const go = (d: string) => {
      if (seen.has(d)) return; seen.add(d);
      const j = this.json(d, 'library.json');
      if (!j) throw new Error('Library ' + d + ' tidak ada.');
      const deps = [...(j.preloadedDependencies || []), ...(all ? [...(j.dynamicDependencies || []), ...(j.editorDependencies || [])] : [])];
      for (const q of deps) go(`${q.machineName}-${q.majorVersion}.${q.minorVersion}`);
      out.push(d);
    };
    roots.forEach(go);
    return out;
  }
}
export const toDir = (lib: string) => lib.replace(' ', '-');
export const toLib = (dir: string) => { const i = dir.lastIndexOf('-'); return dir.slice(0, i) + ' ' + dir.slice(i + 1); };
