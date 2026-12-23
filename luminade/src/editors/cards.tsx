import { useState } from 'preact/hooks';
import type { Card, CardsData } from '../types';
import { newCard } from '../model';
import { move, uid } from '../util';
import { Acts, Area, Dialog, Field, Icon, ImagePick, Rich, Seg, Switch, Text } from '../ui';

const parseBulk = (t: string) => t.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/^(.*?)\s*(?:\t|;|\s\|\s|\s=\s)\s*(.*)$/); return m ? newCard(m[1].trim(), m[2].trim()) : newCard(l, ''); });

export function CardsEditor({ d, on }: { d: CardsData; on(v: any): void }) {
  const [bulk, setBulk] = useState<string | null>(null), [extra, setExtra] = useState<string | null>(null);
  const cs = (cards: Card[]) => on({ ...d, cards });
  const got = bulk ? parseBulk(bulk) : [];
  return <div class="stack">
    {d.cards.map((c, i) => { const s = (p: Partial<Card>) => cs(d.cards.map(x => (x.id === c.id ? { ...x, ...p } : x))), more = extra === c.id;
      return <section key={c.id} class="fc">
        <header><b class="n">{i + 1}</b><button type="button" class="btn sm ghost" aria-expanded={more} onClick={() => setExtra(more ? null : c.id)}>{c.image || c.tip ? 'Ubah gambar dan petunjuk' : 'Tambah gambar atau petunjuk'}</button>
          <Acts what={`kartu ${i + 1}`} i={i} n={d.cards.length} move={x => cs(move(d.cards, i, x))} del={() => cs(d.cards.filter(x => x !== c))} dup={() => cs([...d.cards.slice(0, i + 1), { ...c, id: uid() }, ...d.cards.slice(i + 1)])} /></header>
        <div class="faces"><label class="face"><span>Depan</span>{c.image && <img src={c.image.src} alt="" />}<Area v={c.front} on={(front: string) => s({ front })} placeholder="Istilah atau pertanyaan" /></label>
          <label class="face bk"><span>Belakang</span>{c.image && <img src={c.image.src} alt="" />}<Area v={c.back} on={(back: string) => s({ back })} placeholder="Arti atau jawaban" /></label></div>
        {more && <div class="more"><Field label="Petunjuk di sisi depan"><Text v={c.tip} on={(tip: string) => s({ tip })} placeholder="Opsional" /></Field><ImagePick small v={c.image} on={image => s({ image })} label="Tambah gambar (tampil di kedua sisi)" /></div>}
      </section>; })}
    <div class="adder"><span>{d.cards.length ? 'Tambah kartu' : 'Mulai dengan kartu pertama'}</span><button type="button" class="btn" onClick={() => cs([...d.cards, newCard()])}><Icon n="plus" s={18} />Kartu baru</button><button type="button" class="btn" onClick={() => setBulk('')}><Icon n="list" s={18} />Tempel banyak kartu</button></div>
    {bulk !== null && <Dialog wide title="Tempel banyak kartu" onClose={() => setBulk(null)} foot={<><button class="btn ghost" onClick={() => setBulk(null)}>Batal</button><button class="btn pri" disabled={!got.length} onClick={() => { cs([...d.cards.filter(c => c.front || c.back || c.image), ...got]); setBulk(null); }}>{got.length ? `Tambahkan ${got.length} kartu` : 'Tambahkan kartu'}</button></>}>
      <p>Tulis satu kartu per baris. Pisahkan sisi depan dan belakang dengan titik koma. Salinan dua kolom dari Excel juga bisa langsung ditempel.</p>
      <textarea class="bulk" rows={10} value={bulk} onInput={e => setBulk(e.currentTarget.value)} placeholder={'apple ; apel\nbook ; buku\nschool ; sekolah'} aria-label="Daftar kartu" /></Dialog>}
  </div>;
}
export const CardsSettings = ({ d, on }: { d: CardsData; on(v: any): void }) => <div class="set">
  <div class="fld"><span>Petunjuk untuk siswa</span><Rich v={d.desc} on={desc => on({ ...d, desc })} label="Petunjuk untuk siswa" ph="Opsional. Tampil di atas kartu." /></div>
  <div class="fld"><span>Cara belajar</span><Seg label="Cara belajar" v={d.mode} on={mode => on({ ...d, mode })} opts={[['normal', 'Balik kartu saja'], ['repetition', 'Ulangi sampai hafal']]} />
    <small>{d.mode === 'normal' ? 'Siswa membalik kartu satu per satu.' : 'Siswa menandai benar atau salah. Kartu yang salah muncul lagi di putaran berikutnya.'}</small></div>
  <div class="sws"><Switch v={d.random} on={random => on({ ...d, random })} label="Acak urutan kartu" /></div>
</div>;
