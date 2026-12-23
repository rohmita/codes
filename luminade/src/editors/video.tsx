import { useEffect, useRef, useState } from 'preact/hooks';
import type { Question, VideoData, VideoItem } from '../types';
import { newItem } from '../model';
import { fmtTime, okVideo, parseTime, plain, uid, youtubeId } from '../util';
import { Area, Field, Icon, ImagePick, Rich, Seg, Switch, Text } from '../ui';
import { QuestionForm } from './quiz';

interface Player { seek(t: number): void; pause(): void; play(): void }
let ytReady: Promise<any> | null = null;
const yt = () => ytReady ||= new Promise((ok, no) => {
  const w: any = window; if (w.YT?.Player) return ok(w.YT);
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
  const t = setTimeout(() => { ytReady = null; no(new Error()); }, 12000);
  s.onerror = () => { clearTimeout(t); ytReady = null; no(new Error()); };
  const old = w.onYouTubeIframeAPIReady; w.onYouTubeIframeAPIReady = () => { old?.(); clearTimeout(t); ok(w.YT); };
  document.head.append(s);
});

function Stage({ url, api, onTime, onDur, onPlay, onFail }: { url: string; api: { current: Player | null }; onTime(t: number): void; onDur(d: number): void; onPlay(b: boolean): void; onFail(m: string): void }) {
  const box = useRef<HTMLDivElement>(null), cb = useRef({ onTime, onDur, onPlay, onFail }); cb.current = { onTime, onDur, onPlay, onFail };
  useEffect(() => {
    const el = box.current!, id = youtubeId(url); let dead = false, timer: any, p: any;
    el.innerHTML = ''; api.current = null; cb.current.onFail('');
    if (id) {
      if (location.protocol === 'file:') cb.current.onFail('YouTube tidak bisa diputar karena halaman ini dibuka langsung dari komputer. Buka Luminade lewat alamat web (https), atau isi waktu dan durasi secara manual di bawah. Hasil terbitan tetap berjalan di Moodle.');
      else yt().then(YT => {
        if (dead) return; const h = document.createElement('div'); el.append(h);
        p = new YT.Player(h, { videoId: id, width: '100%', height: '100%', playerVars: { rel: 0, playsinline: 1, origin: location.origin }, events: {
          onReady: () => { api.current = { seek: t => p.seekTo(t, true), pause: () => p.pauseVideo(), play: () => p.playVideo() }; const d = p.getDuration(); if (d) cb.current.onDur(d); timer = setInterval(() => { cb.current.onTime(p.getCurrentTime() || 0); const x = p.getDuration(); if (x) cb.current.onDur(x); }, 250); },
          onStateChange: (e: any) => cb.current.onPlay(e.data === 1),
          onError: (e: any) => cb.current.onFail(e.data === 101 || e.data === 150 ? 'Pemilik video ini tidak mengizinkan videonya disematkan. Pilih video lain.' : 'Video YouTube ini tidak bisa diputar. Periksa alamatnya.'),
        } });
      }).catch(() => !dead && cb.current.onFail('YouTube tidak bisa dihubungi. Periksa koneksi internet, atau isi waktu dan durasi secara manual di bawah.'));
    } else {
      const v = document.createElement('video'); v.src = url; v.controls = true; v.playsInline = true; v.preload = 'metadata'; el.append(v);
      v.onloadedmetadata = () => { api.current = { seek: t => { v.currentTime = t; }, pause: () => v.pause(), play: () => v.play() }; if (isFinite(v.duration)) cb.current.onDur(v.duration); };
      v.ontimeupdate = () => cb.current.onTime(v.currentTime); v.onplay = () => cb.current.onPlay(true); v.onpause = () => cb.current.onPlay(false);
      v.onerror = () => cb.current.onFail('Video tidak bisa diputar. Pakai tautan YouTube atau tautan langsung ke berkas MP4 atau WebM.');
    }
    return () => { dead = true; clearInterval(timer); try { p?.destroy?.(); } catch { /* gone already */ } el.innerHTML = ''; api.current = null; };
  }, [url]);
  return <div class="vid" ref={box} />;
}

const TimeInput = ({ v, on, label, max }: { v: number; on(n: number): void; label: string; max?: number }) => {
  const [t, setT] = useState<string | null>(null);
  return <input class="time" type="text" inputMode="numeric" aria-label={label} value={t ?? fmtTime(v)} onFocus={e => { setT(fmtTime(v)); e.currentTarget.select(); }} onInput={e => setT(e.currentTarget.value)}
    onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} onBlur={() => { const n = t === null ? null : parseTime(t); if (n !== null) on(max ? Math.min(n, max) : n); setT(null); }} />;
};
const NAME: Record<string, string> = { text: 'Teks', image: 'Gambar', question: 'Pertanyaan', jump: 'Lompat' }, IC: Record<string, string> = { text: 'text', image: 'image', question: 'quiz', jump: 'jump' };
const QN: Record<string, string> = { mc: 'Pilihan ganda', tf: 'Benar/salah', short: 'Isian singkat', cloze: 'Isian rumpang' };
const title = (i: VideoItem) => i.label || plain(i.kind === 'question' ? i.q!.text : i.text).slice(0, 50) || (i.kind === 'question' ? QN[i.q!.kind] : NAME[i.kind]);

export function VideoEditor({ d, on }: { d: VideoData; on(v: any): void }) {
  const [url, setUrl] = useState(d.url), [t, setT] = useState(0), [playing, setPlaying] = useState(false), [fail, setFail] = useState('');
  const [sel, setSel] = useState<string | null>(d.items[0]?.id || null), [err, setErr] = useState('');
  const api = useRef<Player | null>(null), over = useRef<HTMLDivElement>(null), line = useRef<HTMLDivElement>(null), drag = useRef<any>(null), latest = useRef(d); latest.current = d;
  useEffect(() => setUrl(d.url), [d.url]);
  const items = d.items.slice().sort((a, b) => a.t - b.t), cur = d.items.find(i => i.id === sel), n = cur ? items.indexOf(cur) : -1;
  const s = (p: Partial<VideoData>) => on({ ...latest.current, ...p });
  const upd = (id: string, p: Partial<VideoItem>) => s({ items: latest.current.items.map(i => (i.id === id ? { ...i, ...p } : i)) });
  const len = d.duration || Math.max(60, ...d.items.map(i => i.t + i.dur + 5));
  const go = (x: number) => { x = Math.max(0, Math.min(len, x)); setT(x); api.current?.seek(x); };
  const add = (k: VideoItem['kind'], q?: Question['kind']) => { api.current?.pause(); const i = newItem(k, d.duration ? Math.min(t, Math.max(0, Math.floor(d.duration) - 1)) : t, q); s({ items: [...d.items, i] }); setSel(i.id); };
  const pick = (i: VideoItem) => { setSel(i.id); api.current?.pause(); go(i.t); };
  const load = (e?: Event) => { e?.preventDefault(); const u = url.trim(); if (!okVideo(u)) return setErr('Tempel alamat lengkap yang diawali https://.'); setErr(''); if (u !== d.url) { setT(0); s({ url: u, duration: 0 }); } };
  const shown = d.items.filter(i => i.id === sel || (t >= i.t - 0.3 && t < i.t + i.dur));
  const lx = (e: PointerEvent) => { const r = line.current!.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * len; };

  return <div class="iv">
    <form class="url" onSubmit={load}><Field label="Alamat video" hint={err ? undefined : 'Tautan YouTube, atau tautan langsung ke berkas MP4 atau WebM.'}><Text v={url} on={setUrl} onBlur={() => url.trim() && okVideo(url.trim()) && load()} placeholder="https://www.youtube.com/watch?v=..." inputMode="url" /></Field><button class="btn pri">Muat video</button>{err && <p class="err" role="alert">{err}</p>}</form>
    {d.url && <>
      <div class="stage"><div class="vbox"><Stage url={d.url} api={api} onTime={setT} onDur={x => { if (Math.abs(x - latest.current.duration) > 0.9) s({ duration: Math.floor(x * 10) / 10 }); }} onPlay={setPlaying} onFail={setFail} />
        {fail && <div class="vfail"><Icon n="warn" s={28} /><p>{fail}</p></div>}
        <div class="vover" ref={over}>{!playing && shown.map(i => <button key={i.id} type="button" class={'vp' + (i.id === sel ? ' on' : '') + (i.poster && (i.kind === 'image' || i.kind === 'text') ? ' ps' : '')} style={{ left: i.x + '%', top: i.y + '%' }} title="Seret untuk memindahkan" aria-label={`Posisi ${title(i)}`}
          onPointerDown={e => { const r = over.current!.getBoundingClientRect(); drag.current = { x: e.clientX, y: e.clientY, ox: i.x, oy: i.y, w: r.width, h: r.height }; e.currentTarget.setPointerCapture(e.pointerId); setSel(i.id); }}
          onPointerMove={e => { const g = drag.current; if (g) upd(i.id, { x: Math.max(0, Math.min(90, g.ox + ((e.clientX - g.x) / g.w) * 100)), y: Math.max(0, Math.min(85, g.oy + ((e.clientY - g.y) / g.h) * 100)) }); }} onPointerUp={() => (drag.current = null)}
          onKeyDown={e => { const k: any = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k) { e.preventDefault(); upd(i.id, { x: Math.max(0, Math.min(90, i.x + k[0])), y: Math.max(0, Math.min(85, i.y + k[1])) }); } }}><Icon n={IC[i.kind]} s={18} /><span>{title(i)}</span></button>)}</div>
      </div></div>
      <div class="tl"><button type="button" class="ib" aria-label={playing ? 'Jeda' : 'Putar'} disabled={!api.current && !playing} onClick={() => (playing ? api.current?.pause() : api.current?.play())}>{playing ? <svg class="ic" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg> : <svg class="ic" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5l12 7-12 7z" /></svg>}</button>
        <TimeInput v={t} on={go} label="Waktu sekarang" />
        <div class="line" ref={line} role="slider" tabIndex={0} aria-label="Garis waktu" aria-valuemin={0} aria-valuemax={Math.round(len)} aria-valuenow={Math.round(t)} aria-valuetext={fmtTime(t)}
          onPointerDown={e => { if ((e.target as HTMLElement).closest('.mk')) return; e.currentTarget.setPointerCapture(e.pointerId); line.current!.dataset.d = '1'; go(lx(e)); }} onPointerMove={e => line.current!.dataset.d && go(lx(e))} onPointerUp={() => delete line.current!.dataset.d}
          onKeyDown={e => { if (e.target !== e.currentTarget) return; if (e.key === 'ArrowRight') go(t + 1); if (e.key === 'ArrowLeft') go(t - 1); }}>
          <i class="bar" style={{ width: Math.min(100, (t / len) * 100) + '%' }} />
          {items.map((i, k) => <button key={i.id} type="button" class={'mk k-' + i.kind} aria-pressed={i.id === sel} style={{ left: (i.t / len) * 100 + '%' }} title={`${fmtTime(i.t)} ${title(i)}`} aria-label={`Interaksi ${k + 1}, ${fmtTime(i.t)}, ${title(i)}`} onClick={() => pick(i)}>{k + 1}</button>)}</div>
        <label class="dur">Durasi <TimeInput v={d.duration} on={duration => s({ duration })} label="Durasi video" /></label></div>
      <div class="adder"><span>Tambah di <b>{fmtTime(t)}</b></span><button type="button" class="btn" onClick={() => add('text')}><Icon n="text" s={18} />Teks</button><button type="button" class="btn" onClick={() => add('image')}><Icon n="image" s={18} />Gambar</button>
        {(['mc', 'tf', 'short', 'cloze'] as const).map(k => <button key={k} type="button" class="btn" onClick={() => add('question', k)}><Icon n="quiz" s={18} />{QN[k]}</button>)}<button type="button" class="btn" onClick={() => add('jump')}><Icon n="jump" s={18} />Lompat ke waktu lain</button></div>
      {items.length > 0 && <div class="chips" role="group" aria-label="Daftar interaksi">{items.map((i, k) => <button key={i.id} type="button" class="chip" aria-pressed={i.id === sel} onClick={() => pick(i)}><b>{fmtTime(i.t)}</b>{title(i)}</button>)}</div>}
      {cur && <section class="item open" key={cur.id}><header><h3>Interaksi {n + 1}: {cur.kind === 'question' ? QN[cur.q!.kind] : NAME[cur.kind]}</h3><div class="acts">
        <button type="button" class="ib" title="Duplikat" aria-label="Duplikat interaksi" onClick={() => { const c = structuredClone(cur); c.id = uid(); c.t += 5; s({ items: [...d.items, c] }); setSel(c.id); }}><Icon n="copy" /></button>
        <button type="button" class="ib del" title="Hapus" aria-label="Hapus interaksi" onClick={() => { s({ items: d.items.filter(i => i !== cur) }); setSel(items[n + 1]?.id || items[n - 1]?.id || null); }}><Icon n="trash" /></button></div></header>
        <div class="item-b"><div class="row wrap times"><div class="fld"><span>Muncul pada</span><div class="row"><TimeInput v={cur.t} on={x => { upd(cur.id, { t: x }); go(x); }} label="Muncul pada" /><button type="button" class="btn sm" onClick={() => upd(cur.id, { t: Math.floor(t) })}>Pakai waktu video ({fmtTime(t)})</button></div></div>
          <Field label="Tampil selama (detik)"><input class="time" type="number" min={1} max={3600} value={cur.dur} onInput={e => upd(cur.id, { dur: Math.max(1, +e.currentTarget.value || 1) })} /></Field></div>
          <Field label={cur.kind === 'jump' ? 'Tulisan pada tombol pilihan' : 'Nama yang tampil di video'}><Text v={cur.label} on={(label: string) => upd(cur.id, { label })} placeholder={cur.kind === 'jump' ? 'Ulangi penjelasan' : 'Misalnya: Cek pemahaman'} /></Field>
          {cur.kind === 'text' && <div class="fld"><span>Isi teks</span><Rich mode="full" v={cur.text} on={text => upd(cur.id, { text })} label="Isi teks" ph="Penjelasan tambahan untuk bagian ini" /></div>}
          {cur.kind === 'image' && <ImagePick v={cur.image} on={image => upd(cur.id, { image })} />}
          {cur.kind === 'jump' && <div class="row wrap times"><Field label="Pertanyaan atau ajakan" class="grow"><Area v={cur.text} on={(text: string) => upd(cur.id, { text })} placeholder="Masih bingung? Tonton lagi bagian ini." /></Field><div class="fld"><span>Lompat ke</span><TimeInput v={cur.to} on={to => upd(cur.id, { to })} label="Lompat ke" /></div></div>}
          {cur.kind === 'question' && <QuestionForm q={cur.q!} on={q => upd(cur.id, { q })} />}
          {(cur.kind === 'text' || cur.kind === 'image') && <div class="fld"><span>Cara tampil</span><Seg label="Cara tampil" v={cur.poster} on={poster => upd(cur.id, { poster })} opts={[[false, 'Tombol yang diklik'], [true, 'Langsung terlihat di video']]} /></div>}
          <div class="row wrap"><Switch v={cur.pause || cur.require} on={pause => upd(cur.id, { pause, ...(pause ? {} : { require: false }) })} label="Jeda video saat muncul" />{cur.kind === 'question' && <Switch v={cur.require} on={require => upd(cur.id, { require, ...(require ? { pause: true } : {}) })} label="Harus dijawab benar sebelum lanjut" />}</div>
        </div></section>}
    </>}
  </div>;
}
export const VideoSettings = ({ d, on }: { d: VideoData; on(v: any): void }) => <div class="set"><div class="sws"><Switch v={d.noSkip} on={noSkip => on({ ...d, noSkip })} label="Siswa tidak bisa melompat maju" hint="Siswa tetap bisa memutar ulang bagian yang sudah ditonton." /></div></div>;
