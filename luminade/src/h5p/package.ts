import { strToU8, zipSync, type Zippable } from 'fflate';
import type { Project, Target } from '../types';
import { build } from './convert';

/** Interactive Book 1.15 prints its title escaped twice, so the book's title takes look-alikes that need no escaping. */
const bookTitle = (t: string) => t.replace(/"([^"]*)"/g, '“$1”').replace(/"/g, '”').replace(/'/g, '’').replace(/&/g, '＆').replace(/</g, '‹').replace(/>/g, '›');

/** The .h5p a Moodle, WordPress or h5p.org site takes: content, h5p.json and every library it needs. */
export function makeH5P(p: Project, target: Target): Blob {
  const b = build(p, target);
  const play = b.set.closure([...new Set(b.libs)], false);
  const all = b.set.closure([...new Set(b.libs)], true);
  const dep = (d: string) => {
    const j = b.set.json(d, 'library.json');
    return { machineName: j.machineName, majorVersion: String(j.majorVersion), minorVersion: String(j.minorVersion) };
  };
  const cc = p.license !== 'U' && p.license !== 'C' && p.license !== 'CC0 1.0';
  const h5p: any = {
    title: p.kind === 'book' && target === 'new' ? bookTitle(p.title.trim()) : p.title.trim(), language: 'und', mainLibrary: b.main.split(' ')[0], embedTypes: ['iframe'],
    license: p.license, ...(cc ? { licenseVersion: '4.0' } : p.license === 'CC0 1.0' ? { license: 'CC0 1.0' } : {}), defaultLanguage: p.lang,
    ...(p.author.trim() ? { authors: [{ name: p.author.trim(), role: 'Author' }] } : {}),
    preloadedDependencies: play.map(dep),
  };
  const z: Zippable = { 'h5p.json': strToU8(JSON.stringify(h5p)), 'content/content.json': strToU8(JSON.stringify(b.params)) };
  for (const [k, v] of Object.entries(b.files)) z['content/' + k] = [v, { level: 0 }];
  for (const d of all) for (const f of Object.keys(b.set.dirs()[d])) z[`${d}/${f}`] = b.set.file(d, f)!;
  return new Blob([zipSync(z, { level: 6 })], { type: 'application/zip' });
}
