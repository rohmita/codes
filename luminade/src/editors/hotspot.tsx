import { useRef, useState } from 'preact/hooks';
import type { HotspotData, Spot } from '../types';
import { newSpot } from '../model';
import { Field, Icon, ImagePick, Rich, Seg, Text } from '../ui';

export const COLORS = ['#3447B8', '#B93A3A', '#16794C', '#9A5B00', '#7A3E9D', '#0F6B78', '#1A2033'];
const GLYPH: Record<string, string> = { plus: '+', question: '?', info: 'i', exclamation: '!' };
export const Colors = ({ v, on }: { v: string; on(c: string): void }) => <div class="cols" role="group" aria-label="Warna">{COLORS.map(c => <button key={c} type="button" aria-pressed={v?.toLowerCase() === c.toLowerCase()} aria-label={`Warna ${c}`} style={{ background: c }} onClick={() => on(c)} />)}<input type="color" value={v} aria-label="Warna lain" title="Warna lain" onInput={e => on(e.currentTarget.value)} /></div>;

export function HotspotEditor({ d, on }: { d: HotspotData; on(v: any): void }) {
  const [sel, setSel] = useState<string | null>(d.spots[0]?.id || null);
  const box = useRef<HTMLDivElement>(null), drag = useRef<{ id: string; moved: boolean } | null>(null);
  const cur = d.spots.find(s => s.id === sel), i = cur ? d.spots.indexOf(cur) : -1;
  const spots = (s: Spot[]) => on({ ...d, spots: s });
  const upd = (id: string, p: Partial<Spot>) => spots(d.spots.map(s => (s.id === id ? { ...s, ...p } : s)));
  const at = (e: PointerEvent | MouseEvent) => { const r = box.current!.getBoundingClientRect(); const c = (v: number) => Math.max(1, Math.min(99, v)); return { x: c(((e.clientX - r.left) / r.width) * 100), y: c(((e.clientY - r.top) / r.height) * 100) }; };
  if (!d.image) return <ImagePick on={image => on({ ...d, image })} label="Pilih gambar yang akan diberi titik" />;
  return <div class="hs">
    <p class="tip">{d.spots.length ? 'Klik gambar untuk menambah titik. Seret titik untuk memindahkannya.' : 'Klik bagian gambar yang ingin dijelaskan.'}</p>
    <div class="stage"><div class="hs-img" ref={box} onClick={e => { if ((e.target as HTMLElement).tagName !== 'IMG') return; const { x, y } = at(e), s = newSpot(x, y); spots([...d.spots, s]); setSel(s.id); setTimeout(() => document.getElementById('spot-title')?.focus(), 30); }}>
      <img src={d.image.src} alt={d.image.alt || 'Gambar utama'} draggable={false} />
      {d.spots.map((s, n) => <button key={s.id} type="button" class={'sp' + (s.id === sel ? ' on' : '')} style={{ left: s.x + '%', top: s.y + '%', background: d.color }} aria-label={`Titik ${n + 1}: ${s.title || 'tanpa judul'}`} aria-pressed={s.id === sel}
        onPointerDown={e => { drag.current = { id: s.id, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={e => { const g = drag.current; if (!g) return; const p = at(e); if (!g.moved && Math.hypot(p.x - s.x, p.y - s.y) < 0.8) return; g.moved = true; upd(s.id, p); }}
        onPointerUp={() => { drag.current = null; setSel(s.id); }} onClick={() => setSel(s.id)}
        onKeyDown={e => { const k: any = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k) { e.preventDefault(); upd(s.id, { x: Math.max(1, Math.min(99, s.x + k[0])), y: Math.max(1, Math.min(99, s.y + k[1])) }); } }}>{GLYPH[d.icon] || '+'}</button>)}
    </div></div>
    {d.spots.length > 0 && <div class="chips" role="group" aria-label="Daftar titik">{d.spots.map((s, n) => <button key={s.id} type="button" class="chip" aria-pressed={s.id === sel} onClick={() => setSel(s.id)}><b>{n + 1}</b>{s.title || 'Tanpa judul'}</button>)}</div>}
    {cur && <section class="item open" key={cur.id}><header><h3>Titik {i + 1}</h3><div class="acts"><button type="button" class="ib del" aria-label={`Hapus titik ${i + 1}`} title="Hapus" onClick={() => { spots(d.spots.filter(s => s !== cur)); setSel(d.spots[i + 1]?.id || d.spots[i - 1]?.id || null); }}><Icon n="trash" /></button></div></header>
      <div class="item-b"><Field label="Judul titik"><Text id="spot-title" v={cur.title} on={(title: string) => upd(cur.id, { title })} placeholder="Nama bagian ini" /></Field>
        <div class="fld"><span>Penjelasan</span><Rich mode="full" v={cur.text} on={text => upd(cur.id, { text })} label="Penjelasan" ph="Teks yang muncul saat titik diklik" /></div>
        <div class="two"><ImagePick small v={cur.image} on={image => upd(cur.id, { image })} label="Tambah gambar penjelas" /><Field label="Alamat video" hint="YouTube atau berkas MP4"><Text v={cur.video} on={(video: string) => upd(cur.id, { video })} placeholder="Opsional, https://..." inputMode="url" /></Field></div></div></section>}
  </div>;
}
export const HotspotSettings = ({ d, on }: { d: HotspotData; on(v: any): void }) => <div class="set">
  <div class="fld"><span>Warna titik</span><Colors v={d.color} on={color => on({ ...d, color })} /></div>
  <div class="fld"><span>Lambang titik</span><Seg label="Lambang titik" v={d.icon} on={icon => on({ ...d, icon })} opts={[['plus', '+'], ['question', '?'], ['info', 'i'], ['exclamation', '!']]} /></div>
  <div class="fld"><span>Gambar utama</span><ImagePick v={d.image} on={image => on({ ...d, image })} /></div>
</div>;
