import type { Project } from './types';
import { blank, KINDS, newQuestion } from './model';
import { clean, uid } from './util';

const HTML = new Set(['text', 'intro', 'desc']);
/** A backup is a file from anywhere: every text loses its markup but the allowed tags, and pictures must be data. */
function scrub(x: any, k = ''): any {
  if (typeof x === 'string') {
    if (k === 'src') return /^data:image\/(png|jpeg|gif);base64,[A-Za-z0-9+/=]+$/.test(x) ? x : '';
    if (k === 'color') return /^#[0-9a-f]{6}$/i.test(x) ? x : '#3447B8';
    return HTML.has(k) ? clean(x, 'full') : x;
  }
  if (Array.isArray(x)) return x.filter(v => v !== null && v !== undefined).map(v => scrub(v, k));
  if (x && typeof x === 'object') {
    if ('src' in x && !scrub(x.src, 'src')) return undefined;
    return Object.fromEntries(Object.entries(x).map(([a, b]) => [a, scrub(b, a)]));
  }
  return x;
}
const arr = (x: any) => (Array.isArray(x) ? x.filter(i => i && typeof i === 'object') : []);
const ids = (a: any[]) => a.map(x => ({ ...x, id: x.id || uid() }));
const ques = (q: any) => ({ ...newQuestion(['mc', 'tf', 'short', 'cloze'].includes(q?.kind) ? q.kind : 'mc'), ...q, id: q?.id || uid(), options: ids(arr(q?.options)), answers: Array.isArray(q?.answers) && q.answers.length ? q.answers.map(String) : [''], cloze: String(q?.cloze || '') });
const fix: Record<string, (d: any) => any> = {
  quiz: d => ({ ...blank('quiz').data, ...d, questions: arr(d.questions).map(ques) }),
  cards: d => ({ ...blank('cards').data, ...d, cards: arr(d.cards).map(c => ({ ...c, id: c.id || uid(), front: String(c.front || ''), back: String(c.back || '') })) }),
  hotspot: d => ({ ...blank('hotspot').data, ...d, spots: arr(d.spots).map(s => ({ ...s, id: s.id || uid(), x: +s.x || 50, y: +s.y || 50 })) }),
  video: d => ({ ...blank('video').data, ...d, url: String(d.url || ''), items: arr(d.items).map(i => ({ dur: 10, x: 40, y: 40, label: '', text: '', to: 0, ...i, id: i.id || uid(), t: +i.t || 0, ...(i.kind === 'question' ? { q: ques(i.q) } : {}) })) }),
  book: d => ({ ...blank('book').data, ...d, cover: { on: true, text: '', ...(d.cover || {}) }, pages: arr(d.pages).map(p => ({ id: p.id || uid(), title: String(p.title || ''), blocks: arr(p.blocks).filter(b => b.data && ['text', 'image', 'video', 'accordion', 'question', 'quiz', 'cards', 'hotspot', 'ivideo'].includes(b.kind)).map(b => ({ id: b.id || uid(), kind: b.kind, data: b.kind === 'question' ? ques(b.data) : b.kind === 'ivideo' ? { title: '', ...fix.video(b.data) } : fix[b.kind] ? { title: '', ...fix[b.kind](b.data) } : b.kind === 'accordion' ? { ...b.data, panels: ids(arr(b.data.panels)) } : b.data })) })) }),
};
export function sanitizeProject(raw: any): Project | null {
  if (!raw || !KINDS[raw.kind as keyof typeof KINDS] || !raw.data) return null;
  const r = scrub(raw), b = blank(raw.kind);
  return { ...b, id: typeof r.id === 'string' && /^[\w-]{8,60}$/.test(r.id) ? r.id : b.id, title: String(r.title || ''), author: String(r.author || ''), license: String(r.license || 'U'), lang: r.lang === 'en' ? 'en' : 'id', created: +r.created || b.created, updated: +r.updated || b.updated, data: fix[raw.kind](r.data) };
}
