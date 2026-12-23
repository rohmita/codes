import { render } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import '@fontsource-variable/plus-jakarta-sans/wght.css';
import '@fontsource-variable/inter/wght.css';
import './styles.css';
import type { Kind, Project } from './types';
import { blank, KINDS } from './model';
import { sample } from './samples';
import * as db from './store';
import { slug, uid } from './util';
import { Art, Ctx, Dialog, Field, Icon, Seg, type Shell, useKey, useShell } from './ui';
import { QuizEditor, QuizSettings } from './editors/quiz';
import { CardsEditor, CardsSettings } from './editors/cards';
import { HotspotEditor, HotspotSettings } from './editors/hotspot';
import { VideoEditor, VideoSettings } from './editors/video';
import { BookEditor, BookSettings, reId } from './editors/book';
import { exportJSON, Preview, Publish } from './publish';
import { readH5P } from './h5p/import';
import { sanitizeProject } from './sanitize';

const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60000); if (m < 1) return 'baru saja'; if (m < 60) return `${m} menit lalu`; if (m < 1440) return `${Math.round(m / 60)} jam lalu`; return new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }); };
const Logo = () => <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="9" fill="#3447B8" /><path d="M10 8v18h14" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round" /><circle cx="22" cy="13" r="4.500" fill="#F2A93B" /></svg>;

function Home({ open, theme, setTheme }: { open(p: Project): void; theme: string; setTheme(): void }) {
  const sh = useShell(), [items, setItems] = useState(db.list()), [q, setQ] = useState(''), [k, setK] = useState<'all' | Kind>('all'), [used, setUsed] = useState(db.usage()), [busy, setBusy] = useState(false), file = useRef<HTMLInputElement>(null);
  const [lost, setLost] = useState<{ p: Project; lost: string[] } | null>(null);
  const re = () => { setItems(db.list()); setUsed(db.usage()); };
  const put = (p: Project) => { try { db.save(p); return true; } catch (e: any) { sh.toast(e.message, true); return false; } };
  const make = async (kind: Kind) => { const p = await sample(kind); if (put(p)) open(p); };
  const take = async (f?: File) => {
    if (!f) return; setBusy(true);
    try {
      if (/\.h5p$/i.test(f.name)) { const r = await readH5P(new Uint8Array(await f.arrayBuffer())); if (put(r.project)) { re(); if (r.lost.length) setLost({ p: r.project, lost: r.lost }); else open(r.project); } }
      else {
        let j: any; try { j = JSON.parse(await f.text()); } catch { throw new Error('Berkas ini bukan cadangan Luminade atau .h5p.'); }
        if (j?.app !== 'luminade' || !Array.isArray(j.projects)) throw new Error('Berkas ini bukan cadangan Luminade atau .h5p.');
        const have = new Set(db.list().map(m => m.id)); let n = 0;
        for (const raw of j.projects) { const p = sanitizeProject(raw); if (!p) continue; if (have.has(p.id)) p.id = uid(); if (!put(p)) break; n++; }
        re(); sh.toast(n ? `${n} proyek diimpor.` : 'Tidak ada proyek yang bisa diimpor.', !n);
      }
    } catch (e: any) { sh.toast(e.message, true); } finally { setBusy(false); }
  };
  const shown = items.filter(i => (k === 'all' || i.kind === k) && (i.title || 'tanpa judul').toLowerCase().includes(q.toLowerCase()));
  const pct = Math.min(100, (used / db.LIMIT) * 100);
  return <div class="home" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); take(e.dataTransfer?.files[0]); }}>
    <header class="top"><div class="brand"><Logo /><b>Luminade</b></div><div class="row"><input ref={file} type="file" accept=".json,.h5p" hidden onChange={e => { take(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} />
      <button class="btn" onClick={() => file.current!.click()}><Icon n="send" s={18} />{busy ? 'Mengimpor' : 'Impor'}</button><button class="ib" aria-label={theme === 'dark' ? 'Pakai tampilan terang' : 'Pakai tampilan gelap'} title={theme === 'dark' ? 'Tampilan terang' : 'Tampilan gelap'} onClick={setTheme}><Icon n={theme === 'dark' ? 'sun' : 'moon'} /></button></div></header>
    <main>
      <h1>Mau membuat materi apa hari ini?</h1><p class="lead">Pilih format. Editor langsung terbuka dengan contoh yang tinggal Anda ubah, lalu terbitkan sebagai H5P untuk Moodle.</p>
      <div class="pick">{(Object.keys(KINDS) as Kind[]).map(x => <button key={x} class={'tile t-' + x} onClick={() => make(x)}><Art k={x} /><b>{KINDS[x].name}</b><span>{KINDS[x].desc}</span></button>)}</div>
      <section class="mine"><div class="mine-h"><h2>Konten saya</h2>{items.length > 0 && <><label class="srch"><Icon n="search" s={18} /><input type="search" placeholder="Cari judul" aria-label="Cari judul" value={q} onInput={e => setQ(e.currentTarget.value)} /></label><select aria-label="Saring format" value={k} onChange={e => setK(e.currentTarget.value as any)}><option value="all">Semua format</option>{(Object.keys(KINDS) as Kind[]).map(x => <option key={x} value={x}>{KINDS[x].name}</option>)}</select></>}</div>
        {!items.length && <p class="empty">Belum ada konten. Pilih salah satu format di atas, atau impor berkas .h5p yang sudah Anda punya untuk diedit di sini.</p>}
        {items.length > 0 && !shown.length && <p class="empty">Tidak ada konten yang cocok dengan pencarian ini.</p>}
        <ul class="list">{shown.map(m => { const get = () => { const p = db.load(m.id); if (!p) sh.toast('Proyek ini tidak bisa dibaca.', true); return p; };
          return <li key={m.id} class={'t-' + m.kind}><button class="go" onClick={() => { const p = get(); if (p) open(p); }}><Art k={m.kind} /><span class="nm"><b>{m.title || 'Tanpa judul'}</b><small>{KINDS[m.kind].name}, {m.info}</small></span><span class="dt">Diubah {ago(m.updated)}</span></button>
            <div class="acts"><button class="ib" title="Unduh cadangan" aria-label={`Unduh cadangan ${m.title}`} onClick={() => { const p = get(); if (p) exportJSON([p], slug(p.title)); }}><Icon n="load" /></button>
              <button class="ib" title="Duplikat" aria-label={`Duplikat ${m.title}`} onClick={() => { const p = get(); if (p && put({ ...reId(p), title: p.title + ' (salinan)', updated: Date.now() })) re(); }}><Icon n="copy" /></button>
              <button class="ib del" title="Hapus" aria-label={`Hapus ${m.title}`} onClick={async () => { if (await sh.confirm({ title: 'Hapus konten ini?', body: `"${m.title || 'Tanpa judul'}" akan dihapus dari peramban ini dan tidak bisa dikembalikan.`, yes: 'Hapus konten' })) { db.remove(m.id); re(); sh.toast('Konten dihapus.'); } }}><Icon n="trash" /></button></div></li>; })}</ul>
        {items.length > 0 && <div class={'quota' + (pct > 80 ? ' hi' : '')}><div><span>Penyimpanan terpakai {pct < 1 ? 'kurang dari 1' : Math.round(pct)}%</span><i><u style={{ width: Math.max(1, pct) + '%' }} /></i></div><p>Konten hanya tersimpan di peramban ini. Unduh cadangan secara berkala.</p><button class="btn sm" onClick={() => { const a = db.list().map(m => db.load(m.id)).filter(Boolean) as Project[]; exportJSON(a, 'cadangan-luminade-' + new Date().toISOString().slice(0, 10)); sh.toast(`${a.length} proyek dicadangkan.`); }}>Cadangkan semua</button></div>}
      </section></main>
    {lost && <Dialog title="Sebagian isi tidak ikut diimpor" onClose={() => setLost(null)} foot={<button class="btn pri" onClick={() => open(lost.p)}>Buka hasil impor</button>}><p>Luminade belum bisa mengedit bagian berikut, jadi bagian ini dilewati:</p><ul>{lost.lost.map(x => <li key={x}>{x}</li>)}</ul></Dialog>}
  </div>;
}

const ED: Record<Kind, any> = { quiz: QuizEditor, cards: CardsEditor, hotspot: HotspotEditor, video: VideoEditor, book: BookEditor };
const ST: Record<Kind, any> = { quiz: QuizSettings, cards: CardsSettings, hotspot: HotspotSettings, video: VideoSettings, book: BookSettings };

function Editor({ first, close }: { first: Project; close(): void }) {
  const sh = useShell(), [p, setP] = useState(first), past = useRef<Project[]>([]), next = useRef<Project[]>([]), stamp = useRef(0), cur = useRef(p), saved = useRef(p);
  const [tab, setTab] = useState<'isi' | 'atur'>('isi'), [state, setState] = useState<'ok' | 'wait' | 'bad'>('ok'), [dlg, setDlg] = useState<'pv' | 'pub' | null>(null), [rev, setRev] = useState(0);
  const flush = () => { if (cur.current === saved.current) return true; try { db.save(cur.current); saved.current = cur.current; setState('ok'); return true; } catch (e: any) { setState('bad'); sh.toast(e.message, true); return false; } };
  const change = (x: Partial<Project>) => {
    const now = Date.now(); if (now - stamp.current > 700 || !past.current.length) { past.current.push(cur.current); if (past.current.length > 80) past.current.shift(); } stamp.current = now; next.current = [];
    cur.current = { ...cur.current, ...x, updated: now }; setP(cur.current); setState('wait');
  };
  const step = (from: typeof past, to: typeof past) => { const x = from.current.pop(); if (!x) return; to.current.push(cur.current); cur.current = x; stamp.current = 0; setP(x); setState('wait'); setRev(r => r + 1); };
  useEffect(() => { const t = setTimeout(flush, 500); return () => clearTimeout(t); }, [p]);
  useEffect(() => { const f = () => { flush(); }, u = (e: BeforeUnloadEvent) => { if (!flush()) e.preventDefault(); }; addEventListener('pagehide', f); addEventListener('beforeunload', u); return () => { removeEventListener('pagehide', f); removeEventListener('beforeunload', u); }; }, []);
  useKey(e => { if (!(e.ctrlKey || e.metaKey) || dlg) return; const k = e.key.toLowerCase(); if (k === 'z' || k === 'y') { e.preventDefault(); (document.activeElement as HTMLElement)?.blur?.(); if (k === 'y' || e.shiftKey) step(next, past); else step(past, next); } if (k === 's') { e.preventDefault(); if (flush()) sh.toast('Tersimpan di peramban ini.'); } });
  const E = ED[p.kind], S = ST[p.kind], data = (d: any) => change({ data: d });
  return <div class={'ed t-' + p.kind}>
    <header class="top"><button class="ib" aria-label="Kembali ke beranda" title="Beranda" onClick={() => { if (flush()) close(); }}><Icon n="back" s={24} /></button>
      <div class="ttl"><input type="text" value={p.title} aria-label="Judul konten" placeholder="Judul konten" onInput={e => change({ title: e.currentTarget.value })} /><small>{KINDS[p.kind].name}<span role="status" class={'sv ' + state}>{state === 'ok' ? 'Tersimpan' : state === 'wait' ? 'Menyimpan' : 'Belum tersimpan'}</span></small></div>
      <div class="row tb"><button class="ib" disabled={!past.current.length} aria-label="Urungkan" title="Urungkan (Ctrl+Z)" onClick={() => step(past, next)}><Icon n="undo" /></button><button class="ib" disabled={!next.current.length} aria-label="Ulangi" title="Ulangi (Ctrl+Y)" onClick={() => step(next, past)}><Icon n="redo" /></button>
        <button class="btn" onClick={() => setDlg('pv')}><Icon n="eye" s={18} /><span>Pratinjau</span></button><button class="btn pri" onClick={() => setDlg('pub')}><Icon n="load" s={18} /><span>Terbitkan</span></button></div></header>
    <div class="tabs" role="tablist"><button role="tab" aria-selected={tab === 'isi'} onClick={() => setTab('isi')}>Isi</button><button role="tab" aria-selected={tab === 'atur'} onClick={() => setTab('atur')}>Pengaturan</button></div>
    <main key={tab}>{tab === 'isi' ? <E d={p.data} on={data} /> : <div class="paper"><S d={p.data} on={data} /><div class="set"><div class="fld"><span>Bahasa tombol untuk siswa</span><Seg label="Bahasa tombol" v={p.lang} on={lang => change({ lang })} opts={[['id', 'Indonesia'], ['en', 'Inggris']]} /></div></div></div>}</main>
    {dlg === 'pv' && <Preview p={p} onClose={() => setDlg(null)} />}{dlg === 'pub' && <Publish p={p} on={change} onClose={() => setDlg(null)} onPreview={() => setDlg('pv')} />}
  </div>;
}

function App() {
  const [p, setP] = useState<Project | null>(null), [msg, setMsg] = useState<{ m: string; bad?: boolean } | null>(null), [ask, setAsk] = useState<any>(null), t = useRef<any>(null);
  const [theme, setTh] = useState(db.pref('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  const shell = useMemo<Shell>(() => ({ toast: (m, bad) => { setMsg({ m, bad }); clearTimeout(t.current); t.current = setTimeout(() => setMsg(null), bad ? 8000 : 4000); }, confirm: o => new Promise(r => setAsk({ ...o, r })) }), []);
  const end = (v: boolean) => { ask.r(v); setAsk(null); };
  return <Ctx.Provider value={shell}>{p ? <Editor key={p.id} first={p} close={() => { setP(null); scrollTo(0, 0); }} /> : <Home open={x => { setP(x); scrollTo(0, 0); }} theme={theme} setTheme={() => { const n = theme === 'dark' ? 'light' : 'dark'; setTh(n); db.pref('theme', n); }} />}
    {ask && <Dialog title={ask.title} onClose={() => end(false)} foot={<><button class="btn ghost" onClick={() => end(false)}>Batal</button><button class="btn dan" onClick={() => end(true)}>{ask.yes}</button></>}><p>{ask.body}</p></Dialog>}
    <div class="toasts" aria-live="polite" popover="manual" ref={(e: any) => { if (!e) return; try { if (msg) { e.hidePopover(); e.showPopover(); } else e.hidePopover(); } catch { /* no popover support: stays in the page */ } }}>{msg && <div class={'toast' + (msg.bad ? ' bad' : '')}>{msg.m}</div>}</div>
  </Ctx.Provider>;
}
render(<App />, document.getElementById('app')!);
