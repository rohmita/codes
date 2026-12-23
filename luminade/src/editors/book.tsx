import { useState } from 'preact/hooks';
import type { Block, BookData, Page } from '../types';
import { newBlock, newPage, newPanel } from '../model';
import { move, plain, uid } from '../util';
import { Acts, Dialog, Field, Icon, ImagePick, Rich, Switch, Text, useShell } from '../ui';
import { QuestionForm, QuizEditor, QuizSettings } from './quiz';
import { CardsEditor, CardsSettings } from './cards';
import { Colors, HotspotEditor, HotspotSettings } from './hotspot';
import { VideoEditor, VideoSettings } from './video';

const BK: [Block['kind'], string, string, string][] = [
  ['text', 'Teks', 'text', 'Judul, paragraf, dan daftar'], ['image', 'Gambar', 'image', 'Foto atau ilustrasi'], ['video', 'Video', 'video', 'YouTube atau MP4'], ['accordion', 'Akordeon', 'panel', 'Panel yang bisa dibuka'],
  ['question', 'Satu soal', 'quiz', 'Cek pemahaman singkat'], ['quiz', 'Kuis', 'check', 'Beberapa soal dengan skor'], ['ivideo', 'Video interaktif', 'clock', 'Pertanyaan di dalam video'], ['cards', 'Flashcards', 'cards', 'Kartu yang bisa dibalik'], ['hotspot', 'Image Hotspot', 'pin', 'Titik penjelasan di gambar'],
];
const NM = Object.fromEntries(BK.map(b => [b[0], b[1]])), ICN = Object.fromEntries(BK.map(b => [b[0], b[2]]));

/** Copies get ids of their own, so that editing one never touches the other. */
export const reId = (x: any): any => (Array.isArray(x) ? x.map(reId) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, k === 'id' ? uid() : reId(v)])) : x);

function BlockForm({ b, on }: { b: Block; on(d: any): void }) {
  const d = b.data, s = (p: any) => on({ ...d, ...p }), [cfg, setCfg] = useState(false);
  const named = (ed: any, st: any) => <><div class="row wrap"><Field label="Judul bagian" class="grow"><Text v={d.title} on={(title: string) => s({ title })} /></Field><button type="button" class="btn" aria-expanded={cfg} onClick={() => setCfg(!cfg)}>{cfg ? 'Tutup pengaturan' : 'Pengaturan'}</button></div>{cfg && <div class="more">{st}</div>}{ed}</>;
  switch (b.kind) {
    case 'text': return <Rich mode="full" v={d.text} on={text => s({ text })} label="Teks" ph="Tulis materi di sini" />;
    case 'image': return <ImagePick v={d.image} on={image => s({ image })} />;
    case 'video': return <Field label="Alamat video" hint="Tautan YouTube, atau tautan langsung ke berkas MP4 atau WebM."><Text v={d.url} on={(url: string) => s({ url })} placeholder="https://www.youtube.com/watch?v=..." inputMode="url" /></Field>;
    case 'question': return <QuestionForm q={d} on={on} />;
    case 'quiz': return named(<QuizEditor d={d} on={on} />, <QuizSettings d={d} on={on} inBook />);
    case 'cards': return named(<CardsEditor d={d} on={on} />, <CardsSettings d={d} on={on} />);
    case 'hotspot': return named(<HotspotEditor d={d} on={on} />, <HotspotSettings d={d} on={on} />);
    case 'ivideo': return named(<VideoEditor d={d} on={on} />, <VideoSettings d={d} on={on} />);
    case 'accordion': return <div class="stack">{d.panels.map((p: any, i: number) => { const u = (x: any) => s({ panels: d.panels.map((q: any) => (q.id === p.id ? { ...q, ...x } : q)) });
      return <div key={p.id} class="pn"><div class="row"><Text class="grow" v={p.title} on={(title: string) => u({ title })} placeholder={`Judul panel ${i + 1}`} aria-label={`Judul panel ${i + 1}`} /><Acts what={`panel ${i + 1}`} i={i} n={d.panels.length} move={x => s({ panels: move(d.panels, i, x) })} del={() => s({ panels: d.panels.filter((q: any) => q !== p) })} /></div><Rich mode="full" v={p.text} on={text => u({ text })} label={`Isi panel ${i + 1}`} ph="Isi yang tampil saat panel dibuka" /></div>; })}
      <div><button type="button" class="btn sm" onClick={() => s({ panels: [...d.panels, newPanel()] })}><Icon n="plus" s={18} />Tambah panel</button></div></div>;
  }
}
const sum = (b: Block) => plain(b.kind === 'text' ? b.data.text : b.kind === 'question' ? b.data.text || b.data.cloze : b.data.title || b.data.image?.alt || b.data.url || '').slice(0, 90);

export function BookEditor({ d, on }: { d: BookData; on(v: any): void }) {
  const sh = useShell();
  const [pg, setPg] = useState(d.pages[0]?.id || 'cover'), [ins, setIns] = useState<number | null>(null), [shut, setShut] = useState<Record<string, boolean>>({});
  const isCover = pg === 'cover', page = d.pages.find(p => p.id === pg) || (isCover ? undefined : d.pages[0]), pi = page ? d.pages.indexOf(page) : -1;
  const pages = (p: Page[]) => on({ ...d, pages: p }), up = (p: Partial<Page>) => pages(d.pages.map(x => (x.id === page!.id ? { ...x, ...p } : x)));
  const add = (k: Block['kind']) => { const b = newBlock(k), at = ins!, l = page!.blocks; up({ blocks: [...l.slice(0, at), b, ...l.slice(at)] }); setIns(null); setTimeout(() => { const e = document.getElementById('b-' + b.id); e?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); (e?.querySelector('.re,input[type=text]') as HTMLElement)?.focus(); }, 60); };
  const Ins = ({ at }: { at: number }) => <div class="ins"><button type="button" onClick={() => setIns(at)} aria-label={`Sisipkan bagian di posisi ${at + 1}`}><Icon n="plus" s={18} />Sisipkan di sini</button></div>;
  return <div class="bk">
    <nav class="pages" aria-label="Halaman buku"><button type="button" class="pgt" aria-current={isCover} onClick={() => setPg('cover')}>Sampul</button>
      {d.pages.map((p, i) => <button key={p.id} type="button" class="pgt" aria-current={p === page} onClick={() => setPg(p.id)}><b>{i + 1}</b>{p.title || 'Tanpa judul'}</button>)}
      <button type="button" class="pgt add" onClick={() => { const p = newPage(`Halaman ${d.pages.length + 1}`); pages([...d.pages, p]); setPg(p.id); }}><Icon n="plus" s={18} />Halaman</button></nav>
    {isCover && <section class="paper"><Switch v={d.cover.on} on={x => on({ ...d, cover: { ...d.cover, on: x } })} label="Tampilkan sampul" hint="Judul buku tampil otomatis di sampul." />
      {d.cover.on && <><div class="fld"><span>Pengantar</span><Rich mode="full" v={d.cover.text} on={text => on({ ...d, cover: { ...d.cover, text } })} label="Pengantar" ph="Buku ini membahas ..." /></div><div class="fld"><span>Gambar sampul</span><ImagePick v={d.cover.image} on={image => on({ ...d, cover: { ...d.cover, image } })} /></div></>}</section>}
    {page && <section class="paper" key={page.id}><div class="ph"><input class="ptitle" type="text" value={page.title} onInput={e => up({ title: e.currentTarget.value })} aria-label="Judul halaman" placeholder="Judul halaman" />
      <div class="acts"><button class="ib" type="button" disabled={pi === 0} aria-label="Geser halaman ke kiri" title="Geser ke kiri" onClick={() => pages(move(d.pages, pi, -1))}><Icon n="left" /></button><button class="ib" type="button" disabled={pi === d.pages.length - 1} aria-label="Geser halaman ke kanan" title="Geser ke kanan" onClick={() => pages(move(d.pages, pi, 1))}><Icon n="right" /></button>
        <button class="ib" type="button" aria-label="Duplikat halaman" title="Duplikat" onClick={() => { const c = reId(page); c.title += ' (salinan)'; pages([...d.pages.slice(0, pi + 1), c, ...d.pages.slice(pi + 1)]); setPg(c.id); }}><Icon n="copy" /></button>
        <button class="ib del" type="button" disabled={d.pages.length < 2} aria-label="Hapus halaman" title="Hapus halaman" onClick={async () => { if (page.blocks.length && !(await sh.confirm({ title: 'Hapus halaman ini?', body: `"${page.title || 'Tanpa judul'}" berisi ${page.blocks.length} bagian. Penghapusan bisa dibatalkan dengan Urungkan.`, yes: 'Hapus halaman' }))) return; pages(d.pages.filter(p => p !== page)); setPg((d.pages[pi - 1] || d.pages[pi + 1]).id); }}><Icon n="trash" /></button></div></div>
      {page.blocks.map((b, i) => <div key={b.id}>{<Ins at={i} />}<section id={'b-' + b.id} class={'blk' + (shut[b.id] ? ' shut' : '')}><header><button type="button" class="blk-h" aria-expanded={!shut[b.id]} onClick={() => setShut({ ...shut, [b.id]: !shut[b.id] })}><Icon n={ICN[b.kind]} /><b>{NM[b.kind]}</b>{shut[b.id] && <span>{sum(b)}</span>}<Icon n={shut[b.id] ? 'down' : 'up'} s={18} /></button>
        <Acts what={NM[b.kind].toLowerCase()} i={i} n={page.blocks.length} move={x => up({ blocks: move(page.blocks, i, x) })} dup={() => up({ blocks: [...page.blocks.slice(0, i + 1), reId(b), ...page.blocks.slice(i + 1)] })} del={() => { up({ blocks: page.blocks.filter(x => x !== b) }); sh.toast(`${NM[b.kind]} dihapus. Tekan Urungkan untuk mengembalikannya.`); }} /></header>
        {!shut[b.id] && <div class="blk-b"><BlockForm b={b} on={data => up({ blocks: page.blocks.map(x => (x.id === b.id ? { ...x, data } : x)) })} /></div>}</section></div>)}
      <button type="button" class="addblk" onClick={() => setIns(page.blocks.length)}><Icon n="plus" s={22} />{page.blocks.length ? 'Tambah bagian' : 'Tambah isi pertama di halaman ini'}</button>
    </section>}
    {ins !== null && <Dialog wide title="Tambah ke halaman" onClose={() => setIns(null)}><div class="pal">{BK.map(([k, t, ic, h]) => <button key={k} type="button" onClick={() => add(k)}><Icon n={ic} s={26} /><span><b>{t}</b><small>{h}</small></span></button>)}</div></Dialog>}
  </div>;
}
export const BookSettings = ({ d, on }: { d: BookData; on(v: any): void }) => <div class="set"><div class="fld"><span>Warna buku</span><Colors v={d.color} on={color => on({ ...d, color })} /></div><div class="sws"><Switch v={d.summary} on={summary => on({ ...d, summary })} label="Halaman rangkuman di akhir" hint="Diperlukan agar siswa bisa mengirim nilai ke Moodle." /></div></div>;
