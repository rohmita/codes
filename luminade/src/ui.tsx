import { createContext, type ComponentChildren } from 'preact';
import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Img, Kind } from './types';
import { clean, readImage, TAGS } from './util';

const P: Record<string, string> = {
  back: 'M15 5l-7 7 7 7', undo: 'M9 7H15a5 5 0 010 10H8M9 7l3-3M9 7l3 3', redo: 'M15 7H9a5 5 0 000 10h7M15 7l-3-3M15 7l-3 3', plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18',
  up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', mup: 'M12 19V5M6 11l6-6 6 6', mdown: 'M12 5v14M6 13l6 6 6-6', left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z',
  send: 'M12 16V4M7 9l5-5 5 5M5 20h14', load: 'M12 4v12M7 11l5 5 5-5M5 20h14', sun: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19', moon: 'M20 14A8 8 0 1110 4a7 7 0 0010 10z', search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01', text: 'M5 6h14M12 6v13M9 19h6', video: 'M4 6h16v12H4zM10 9l5 3-5 3z', check: 'M5 12l5 5 9-10', quiz: 'M9 9a3 3 0 115 2.2c-1.2.9-2 1.5-2 2.8M12 18h.01M12 3a9 9 0 100 18 9 9 0 000-18z', cards: 'M7 8h13v12H7zM4 16V4h13', pin: 'M12 21s7-6.5 7-12a7 7 0 10-14 0c0 5.500 7 12 7 12zM12 7a2.500 2.500 0 100 5 2.500 2.500 0 000-5z',
  panel: 'M4 6h16M4 12h16M4 18h16M17 5l1.500 1.500', jump: 'M4 7h9a5 5 0 010 10H8M11 14l-3 3 3 3', clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2', warn: 'M12 4l9 16H3zM12 10v4M12 17h.01', link: 'M10 14a4 4 0 006 0l3-3a4 4 0 00-6-6l-1 1M14 10a4 4 0 00-6 0l-3 3a4 4 0 006 6l1-1', list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01', num: 'M10 6h10M10 12h10M10 18h10M4 5l1.500-1v5M4 14h3l-3 4h3',
};
export const Icon = ({ n, s = 20 }: { n: string; s?: number }) => <svg class="ic" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={P[n]} /></svg>;

/** A small working picture of each format; it plays while its tile is hovered or focused. */
export function Art({ k }: { k: Kind }) {
  return <svg class={'art art-' + k} viewBox="0 0 160 100" aria-hidden="true">
    {k === 'book' && <><path class="pg" d="M80 24C66 14 44 14 26 19v58c18-5 40-5 54 5z" /><path class="pg" d="M80 24c14-10 36-10 54-5v58c-18-5-40-5-54 5z" /><path class="ln" d="M36 32c11-2 22-2 33 2M36 44c11-2 22-2 33 2M36 56c11-2 22-2 33 2" /><g class="leaf"><path class="pg2" d="M80 24c14-10 36-10 54-5v58c-18-5-40-5-54 5z" /><circle class="dot" cx="107" cy="40" r="9" /><path class="ln" d="M92 60c10-3 20-4 31-3" /></g></>}
    {k === 'video' && <><rect class="pg" x="22" y="12" width="116" height="62" rx="6" /><path class="dot" d="M72 31l22 12-22 12z" /><path class="tr" d="M22 88h116" /><path class="tr on" d="M22 88h116" /><g class="pins"><circle cx="52" cy="88" r="5" /><circle cx="86" cy="88" r="5" /><circle cx="116" cy="88" r="5" /></g></>}
    {k === 'quiz' && <>{[16, 42, 68].map((y, i) => <g key={y} class={'op op' + i}><rect class="pg" x="24" y={y} width="112" height="19" rx="5" /><circle class="rb" cx="36" cy={y + 9.5} r="4.500" /><path class="ln" d={`M48 ${y + 9.5}h${[54, 70, 42][i]}`} /></g>)}<path class="tick" d="M116 51l4 4 8-9" /></>}
    {k === 'cards' && <><rect class="pg2" x="52" y="12" width="74" height="66" rx="7" transform="rotate(7 89 45)" /><g class="flip"><rect class="pg" x="38" y="18" width="78" height="66" rx="7" /><path class="ln" d="M54 44h46M62 57h30" /></g></>}
    {k === 'hotspot' && <><rect class="pg" x="22" y="12" width="116" height="76" rx="6" /><path class="pg2" d="M23 78l32-32 24 24 16-15 42 28v0a5 5 0 01-5 4H28a5 5 0 01-5-5z" /><g class="pulse"><circle class="ring" cx="56" cy="38" r="8" /><circle class="dot" cx="56" cy="38" r="6" /></g><g class="pulse p2"><circle class="ring" cx="104" cy="50" r="8" /><circle class="dot" cx="104" cy="50" r="6" /></g></>}
  </svg>;
}

export interface Shell { toast(m: string, bad?: boolean): void; confirm(o: { title: string; body: string; yes: string }): Promise<boolean> }
export const Ctx = createContext<Shell>(null as any);
export const useShell = () => useContext(Ctx);

export function Dialog({ title, onClose, children, wide, foot }: { title: string; onClose(): void; children: ComponentChildren; wide?: boolean | 'full'; foot?: ComponentChildren }) {
  const r = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => { const d = r.current!; d.showModal(); return () => d.close(); }, []);
  return <dialog ref={r} class={'dlg' + (wide === 'full' ? ' dlg-full' : wide ? ' dlg-wide' : '')} aria-label={title} onCancel={e => { e.preventDefault(); onClose(); }} onMouseDown={e => { if (e.target === r.current) onClose(); }}>
    <div class="dlg-in"><header><h2>{title}</h2><button class="ib" aria-label="Tutup" onClick={onClose}><Icon n="x" /></button></header><div class="dlg-b">{children}</div>{foot && <footer>{foot}</footer>}</div>
  </dialog>;
}

export const Field = ({ label, hint, children, class: c = '' }: { label: string; hint?: string; children: ComponentChildren; class?: string }) =>
  <label class={'fld ' + c}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
export const Text = ({ v, on, ...p }: any) => <input type="text" value={v ?? ''} onInput={(e: any) => on(e.currentTarget.value)} {...p} />;
export function Area({ v, on, ...p }: any) {
  const r = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => { if (CSS.supports('field-sizing', 'content')) return; const t = r.current!; t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; }, [v]);
  return <textarea ref={r} rows={2} value={v ?? ''} onInput={(e: any) => on(e.currentTarget.value)} {...p} />;
}
export const Switch = ({ v, on, label, hint }: { v: boolean; on(b: boolean): void; label: string; hint?: string }) =>
  <label class="sw"><input type="checkbox" role="switch" checked={v} onChange={e => on(e.currentTarget.checked)} /><i /><span>{label}{hint && <small>{hint}</small>}</span></label>;
export const Seg = ({ v, on, opts, label }: { v: any; on(v: any): void; opts: [any, string][]; label: string }) =>
  <div class="seg" role="group" aria-label={label}>{opts.map(([k, t]) => <button key={String(k)} type="button" aria-pressed={v === k} onClick={() => on(k)}>{t}</button>)}</div>;
export const Acts = ({ i, n, move, del, dup, what }: { i: number; n: number; move(d: number): void; del(): void; dup?(): void; what: string }) => <div class="acts">
  <button class="ib" type="button" disabled={i === 0} aria-label={`Naikkan ${what}`} title="Naikkan" onClick={() => move(-1)}><Icon n="mup" /></button>
  <button class="ib" type="button" disabled={i === n - 1} aria-label={`Turunkan ${what}`} title="Turunkan" onClick={() => move(1)}><Icon n="mdown" /></button>
  {dup && <button class="ib" type="button" aria-label={`Duplikat ${what}`} title="Duplikat" onClick={dup}><Icon n="copy" /></button>}
  <button class="ib del" type="button" aria-label={`Hapus ${what}`} title="Hapus" onClick={del}><Icon n="trash" /></button>
</div>;

/** Formatted text. `mode` limits it to the tags that the H5P field behind it takes. */
export function Rich({ v, on, mode = 'inline', label, ph }: { v: string; on(h: string): void; mode?: keyof typeof TAGS; label: string; ph?: string }) {
  const r = useRef<HTMLDivElement>(null), last = useRef<string | null>(null);
  const [linking, setLinking] = useState<string | null>(null);
  const range = useRef<Range | null>(null);
  useLayoutEffect(() => { if (v !== last.current) { r.current!.innerHTML = clean(v, mode); last.current = v; } }, [v]);
  const emit = () => { const h = clean(r.current!.innerHTML, mode); const out = h.replace(/<\/?(p|br)>/g, '').trim() || /<(ul|ol)/.test(h) ? h : ''; if (out !== last.current) { last.current = out; on(out); } };
  const cmd = (c: string, a?: string) => { r.current!.focus(); document.execCommand('styleWithCSS', false, 'false'); document.execCommand(c, false, a); emit(); };
  const B = ({ c, a, t, children }: any) => <button type="button" tabIndex={-1} title={t} aria-label={t} onMouseDown={e => { e.preventDefault(); cmd(c, a); }}>{children}</button>;
  const isIn = (t: string) => { let n: any = getSelection()?.anchorNode; while (n && n !== r.current) { if (n.nodeName === t) return true; n = n.parentNode; } return false; };
  return <div class={'rich rich-' + mode}>
    <div class="rt" role="toolbar" aria-label="Format teks">
      {mode === 'full' && <><button type="button" tabIndex={-1} title="Judul" aria-label="Judul" onMouseDown={e => { e.preventDefault(); cmd('formatBlock', isIn('H2') ? 'p' : 'h2'); }}>Judul</button><button type="button" tabIndex={-1} title="Subjudul" aria-label="Subjudul" onMouseDown={e => { e.preventDefault(); cmd('formatBlock', isIn('H3') ? 'p' : 'h3'); }}>Subjudul</button></>}
      <B c="bold" t="Tebal (Ctrl+B)"><b>B</b></B><B c="italic" t="Miring (Ctrl+I)"><i>I</i></B>
      <B c="superscript" t="Pangkat"><span>x<sup>2</sup></span></B><B c="subscript" t="Indeks bawah"><span>x<sub>2</sub></span></B>
      {mode === 'full' && <><B c="insertUnorderedList" t="Daftar butir"><Icon n="list" s={18} /></B><B c="insertOrderedList" t="Daftar bernomor"><Icon n="num" s={18} /></B>
        <button type="button" tabIndex={-1} title="Tautan" aria-label="Tautan" onMouseDown={e => { e.preventDefault(); const s = getSelection(); if (s?.rangeCount && r.current!.contains(s.anchorNode)) { range.current = s.getRangeAt(0).cloneRange(); setLinking('https://'); } else r.current!.focus(); }}><Icon n="link" s={18} /></button></>}
    </div>
    {linking !== null && <form class="lk" onSubmit={e => {
      e.preventDefault(); const s = getSelection()!; r.current!.focus(); s.removeAllRanges(); s.addRange(range.current!);
      if (/^https?:\/\/\S+/.test(linking)) { if (s.isCollapsed) document.execCommand('insertHTML', false, clean(`<a href="${linking.replace(/"/g, '')}">${linking.replace(/</g, '&lt;')}</a>`)); else document.execCommand('createLink', false, linking); }
      emit(); setLinking(null);
    }}><input type="url" aria-label="Alamat tautan" value={linking} onInput={e => setLinking(e.currentTarget.value)} autofocus /><button class="btn sm">Pasang tautan</button><button type="button" class="btn sm ghost" onClick={() => setLinking(null)}>Batal</button></form>}
    <div ref={r} class="re" contentEditable role="textbox" aria-multiline={mode !== 'line'} aria-label={label} data-ph={ph} onInput={emit}
      onFocus={() => document.execCommand('defaultParagraphSeparator', false, 'p')}
      onBlur={() => { if (!r.current!.textContent!.trim() && !r.current!.querySelector('li')) r.current!.innerHTML = ''; emit(); }}
      onKeyDown={e => { if (mode === 'line' && e.key === 'Enter') e.preventDefault(); }}
      onPaste={e => { e.preventDefault(); const h = e.clipboardData!.getData('text/html'), t = e.clipboardData!.getData('text/plain'); if (h) document.execCommand('insertHTML', false, clean(h, mode)); else document.execCommand('insertText', false, mode === 'line' ? t.replace(/\s+/g, ' ') : t); emit(); }} />
  </div>;
}

export function ImagePick({ v, on, label = 'Pilih gambar', small, noPreview }: { v?: Img; on(i?: Img): void; label?: string; small?: boolean; noPreview?: boolean }) {
  const sh = useShell(), [busy, setBusy] = useState(false), [over, setOver] = useState(false), inp = useRef<HTMLInputElement>(null);
  const take = async (f?: File | null) => {
    if (!f) return; setBusy(true);
    try { on({ ...(await readImage(f)), alt: v?.alt || '' }); } catch (e: any) { sh.toast(e.message, true); } finally { setBusy(false); }
  };
  const file = <input ref={inp} type="file" accept="image/*" hidden onChange={e => { take(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} />;
  if (!v) return <div class={'drop' + (small ? ' sm' : '') + (over ? ' over' : '')} onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); take(e.dataTransfer?.files[0]); }}>
    {file}<button type="button" onClick={() => inp.current!.click()}><Icon n="image" s={small ? 18 : 28} />{busy ? 'Memproses gambar' : label}{!small && <small>Klik, atau seret berkas ke sini. Gambar besar dikecilkan otomatis.</small>}</button>
  </div>;
  return <div class={'pic' + (small ? ' sm' : '')}>
    {file}{!noPreview && <img src={v.src} alt="" />}
    <div class="pic-f"><Field label="Keterangan gambar" hint={small ? undefined : 'Dibacakan untuk pengguna yang tidak bisa melihat gambar.'}><Text v={v.alt} on={(alt: string) => on({ ...v, alt })} placeholder="Misalnya: Diagram siklus air" /></Field>
      <div class="row"><button type="button" class="btn sm" onClick={() => inp.current!.click()}>{busy ? 'Memproses' : 'Ganti gambar'}</button><button type="button" class="btn sm ghost" onClick={() => on(undefined)}>Hapus gambar</button></div></div>
  </div>;
}

export function useKey(fn: (e: KeyboardEvent) => void) {
  const r = useRef(fn); r.current = fn;
  useEffect(() => { const h = (e: KeyboardEvent) => r.current(e); addEventListener('keydown', h); return () => removeEventListener('keydown', h); }, []);
}
