export const uid = () => {
  const c: any = globalThis.crypto;
  if (c?.randomUUID) return c.randomUUID() as string;
  const b = c.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};

export const esc = (s: string) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');

const parse = (html: string) => new DOMParser().parseFromString(`<body>${html || ''}</body>`, 'text/html').body;
export const plain = (html: string) => (parse((html || '').replace(/<(br|\/p|\/li|\/h\d)[^>]*>/gi, '$& ')).textContent || '').replace(/\s+/g, ' ').trim();

export const TAGS = {
  full: ['P', 'BR', 'STRONG', 'EM', 'DEL', 'A', 'UL', 'OL', 'LI', 'H2', 'H3', 'SUB', 'SUP'],
  inline: ['P', 'BR', 'STRONG', 'EM', 'SUB', 'SUP'],
  line: ['STRONG', 'EM', 'SUB', 'SUP'],
};
const RENAME: Record<string, string> = { B: 'STRONG', I: 'EM', DIV: 'P', STRIKE: 'DEL', S: 'DEL', H1: 'H2', H4: 'H3', H5: 'H3', H6: 'H3' };
const DROP = ['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'NOSCRIPT', 'SVG', 'MATH', 'FORM', 'HEAD', 'TITLE'];

/** Keeps only the listed tags, with no attribute but a safe href. */
export function clean(html: string, mode: keyof typeof TAGS = 'full'): string {
  const allow = TAGS[mode];
  const walk = (n: Node): string => {
    if (n.nodeType === 3) return esc(n.nodeValue || '').replace(/&#039;/g, "'").replace(/&quot;/g, '"').replace(/\u00a0/g, ' ');
    if (n.nodeType !== 1) return '';
    const el = n as HTMLElement;
    let tag = el.tagName.toUpperCase();
    if (DROP.includes(tag)) return '';
    tag = RENAME[tag] || tag;
    let inner = [...el.childNodes].map(walk).join('');
    if (tag === 'SPAN') {
      if (/^(bold|[6-9]00)$/.test(el.style.fontWeight)) inner = `<strong>${inner}</strong>`;
      if (el.style.fontStyle === 'italic') inner = `<em>${inner}</em>`;
      return inner;
    }
    if (!allow.includes(tag)) return inner + (/^(P|LI|TR|H\d)$/.test(tag) && inner ? ' ' : '');
    if (tag === 'BR') return '<br>';
    if (tag === 'P' && /<(p|ul|ol|h2|h3)[ >]/.test(inner)) return inner;
    const t = tag.toLowerCase();
    if (t === 'a') {
      const href = el.getAttribute('href') || '';
      return /^(https?:|mailto:)/i.test(href) ? `<a href="${esc(href)}" target="_blank">${inner}</a>` : inner;
    }
    return `<${t}>${inner}</${t}>`;
  };
  return [...parse(html).childNodes].map(walk).join('').trim();
}
export const isEmpty = (html?: string) => !plain(html || '');

const SUP: Record<string, string> = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻', '−': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ', i: 'ⁱ' };
const SUB: Record<string, string> = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '+': '₊', '-': '₋', '−': '₋', '=': '₌', '(': '₍', ')': '₎' };
/** Some H5P text fields refuse sub/sup, so what has a Unicode form is written with it. */
export const flattenScripts = (html: string) =>
  html.replace(/<(sub|sup)>(.*?)<\/\1>/g, (_, t, s) => [...s].map(c => (t === 'sup' ? SUP : SUB)[c] || c).join(''));

export const fmtTime = (s: number) => {
  s = Math.max(0, Math.round(s || 0));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), d = s % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(d).padStart(2, '0');
};
export const parseTime = (v: string): number | null => {
  const p = v.trim().replace(/[.,]/g, ':').split(':');
  if (!p.length || p.length > 3 || p.some(x => !/^\d+$/.test(x))) return null;
  return p.reduce((a, x) => a * 60 + +x, 0);
};

export const youtubeId = (u: string) => u.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/)?.[1] || null;
export const videoMime = (u: string) => {
  if (youtubeId(u)) return 'video/YouTube';
  const x = u.split(/[?#]/)[0].toLowerCase();
  return x.endsWith('.webm') ? 'video/webm' : /\.og[gv]$/.test(x) ? 'video/ogg' : 'video/mp4';
};
export const okVideo = (u: string) => /^https?:\/\/\S+\.\S+|^https?:\/\/localhost/i.test(u || '');

export const slug = (s: string) => (s || 'luminade').normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').toLowerCase().slice(0, 60) || 'luminade';

export function download(data: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

/** Shrinks a picture so that it fits in localStorage; keeps PNG only where it is transparent. */
export async function readImage(file: Blob, max = 1280): Promise<Img> {
  if (!/^image\/(png|jpe?g|gif|webp|bmp|svg\+xml|avif)$/.test(file.type)) throw new Error('Berkas ini bukan gambar yang didukung. Pakai JPG, PNG, WebP, atau GIF.');
  const url = URL.createObjectURL(file);
  try {
    const im = await new Promise<HTMLImageElement>((ok, no) => {
      const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Gambar tidak bisa dibaca. Coba simpan ulang sebagai JPG atau PNG.')); i.src = url;
    });
    const iw = im.naturalWidth || 1000, ih = im.naturalHeight || 700;
    const k = Math.min(1, max / Math.max(iw, ih));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(iw * k)); c.height = Math.max(1, Math.round(ih * k));
    const g = c.getContext('2d')!;
    g.drawImage(im, 0, 0, c.width, c.height);
    let alpha = false;
    if (!/jpe?g|bmp/.test(file.type)) {
      const d = g.getImageData(0, 0, c.width, c.height).data;
      for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { alpha = true; break; }
    }
    let src = alpha ? c.toDataURL('image/png') : '';
    if (!alpha || src.length > 900_000) {
      g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      src = c.toDataURL('image/jpeg', 0.82);
    }
    return { src, w: c.width, h: c.height };
  } finally { URL.revokeObjectURL(url); }
}
import type { Img } from './types';
export const move = <T,>(a: T[], i: number, d: number) => {
  const j = i + d; if (j < 0 || j >= a.length) return a;
  const b = a.slice(); [b[i], b[j]] = [b[j], b[i]]; return b;
};
