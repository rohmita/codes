import { useRef, useState } from 'preact/hooks';
import type { Question, QuizData } from '../types';
import { newQuestion } from '../model';
import { move, plain, uid } from '../util';
import { Acts, Area, Field, Icon, ImagePick, Rich, Seg, Switch, Text } from '../ui';

export const QK: [Question['kind'], string][] = [['mc', 'Pilihan ganda'], ['tf', 'Benar/salah'], ['short', 'Isian singkat'], ['cloze', 'Isian rumpang']];
const kindName = (k: string) => QK.find(x => x[0] === k)![1];
type On<T> = (v: T) => void;

export function QuestionForm({ q, on, fixedKind }: { q: Question; on: On<Question>; fixedKind?: boolean }) {
  const s = (p: Partial<Question>) => on({ ...q, ...p });
  const [more, setMore] = useState(!!(q.fbOk || q.fbNo || q.image));
  const [each, setEach] = useState(q.options.some(o => o.fb));
  const cz = useRef<HTMLDivElement>(null);
  const setKind = (kind: Question['kind']) => s({ kind, options: kind === 'mc' && !q.options.length ? newQuestion('mc').options : q.options, answers: q.answers?.length ? q.answers : [''] });
  const opt = (i: number, p: any) => s({ options: q.options.map((o, j) => (j === i ? { ...o, ...p } : o)) });
  const blankSel = () => {
    const t = cz.current!.querySelector('textarea')!; let a = t.selectionStart, b = t.selectionEnd; const v = t.value;
    if (a === b) { while (a > 0 && /[^\s*.,;!?()]/.test(v[a - 1])) a--; while (b < v.length && /[^\s*.,;!?()]/.test(v[b])) b++; }
    if (a === b) return t.focus();
    const w = v.slice(a, b);
    if (v[a - 1] === '*' && v[b] === '*') s({ cloze: v.slice(0, a - 1) + w + v.slice(b + 1) });
    else if (!w.includes('*')) s({ cloze: v.slice(0, a) + '*' + w.trim() + '*' + (/\s$/.test(w) ? ' ' : '') + v.slice(b) });
    t.focus();
  };
  return <div class="qf">
    {!fixedKind && <Seg label="Jenis soal" v={q.kind} on={setKind} opts={QK} />}
    <div class="fld"><span>{q.kind === 'cloze' ? 'Petunjuk pengerjaan' : q.kind === 'tf' ? 'Pernyataan' : 'Pertanyaan'}</span>
      <Rich v={q.text} on={text => s({ text })} label="Pertanyaan" ph={q.kind === 'cloze' ? 'Lengkapi kalimat berikut.' : q.kind === 'tf' ? 'Tulis pernyataan yang dinilai benar atau salah' : 'Tulis pertanyaan'} /></div>

    {q.kind === 'mc' && <fieldset class="opts"><legend>Pilihan jawaban <small>Klik lingkaran untuk menandai jawaban benar. Boleh lebih dari satu.</small></legend>
      {q.options.map((o, i) => <div key={o.id} class={'opt' + (o.ok ? ' ok' : '')}>
        <button type="button" class="mark" role="checkbox" aria-checked={o.ok} aria-label={`Pilihan ${i + 1} benar`} title={o.ok ? 'Jawaban benar' : 'Tandai sebagai benar'} onClick={() => opt(i, { ok: !o.ok })}>{o.ok && <Icon n="check" s={18} />}</button>
        <div class="opt-b"><Rich mode="line" v={o.text} on={text => opt(i, { text })} label={`Pilihan ${i + 1}`} ph={`Pilihan ${i + 1}`} />
          {each && <Text class="fb" v={o.fb} on={(fb: string) => opt(i, { fb })} placeholder="Umpan balik bila pilihan ini dipilih (opsional)" aria-label={`Umpan balik pilihan ${i + 1}`} />}</div>
        <button type="button" class="ib del" aria-label={`Hapus pilihan ${i + 1}`} disabled={q.options.length <= 2} onClick={() => s({ options: q.options.filter((_, j) => j !== i) })}><Icon n="x" /></button>
      </div>)}
      <div class="row wrap"><button type="button" class="btn sm ghost" onClick={() => s({ options: [...q.options, { id: uid(), text: '', ok: false }] })}><Icon n="plus" s={18} />Tambah pilihan</button>{!each && <button type="button" class="btn sm ghost" onClick={() => setEach(true)}><Icon n="plus" s={18} />Umpan balik tiap pilihan</button>}</div>
    </fieldset>}

    {q.kind === 'tf' && <div class="fld"><span>Jawaban yang tepat</span><Seg label="Jawaban yang tepat" v={q.answer} on={answer => s({ answer })} opts={[[true, 'Benar'], [false, 'Salah']]} /></div>}

    {q.kind === 'short' && <fieldset class="opts"><legend>Jawaban yang diterima <small>Tambahkan ejaan atau sinonim lain yang juga dianggap benar.</small></legend>
      {q.answers.map((a, i) => <div key={i} class="opt"><div class="opt-b"><Text v={a} on={(v: string) => s({ answers: q.answers.map((x, j) => (j === i ? v : x)) })} placeholder={i ? 'Jawaban alternatif' : 'Jawaban utama'} aria-label={`Jawaban ${i + 1}`} /></div>
        <button type="button" class="ib del" aria-label={`Hapus jawaban ${i + 1}`} disabled={q.answers.length <= 1} onClick={() => s({ answers: q.answers.filter((_, j) => j !== i) })}><Icon n="x" /></button></div>)}
      <button type="button" class="btn sm ghost" onClick={() => s({ answers: [...q.answers, ''] })}><Icon n="plus" s={18} />Tambah jawaban</button></fieldset>}

    {q.kind === 'cloze' && <div class="fld" ref={cz}><span>Teks rumpang</span>
      <Area v={q.cloze} on={(cloze: string) => s({ cloze })} aria-label="Teks rumpang" placeholder="Ibu kota Indonesia adalah *Jakarta*." />
      <div class="row"><button type="button" class="btn sm" onMouseDown={e => e.preventDefault()} onClick={blankSel}>Kosongkan kata yang dipilih</button><small>Kata di antara tanda * menjadi kolom isian. Pisahkan jawaban alternatif dengan garis miring, misalnya *oksigen/O2*.</small></div>
      {q.cloze.includes('*') && <p class="cz-pv" aria-label="Hasil">{q.cloze.split(/(\*[^*\n]+\*)/).map((x, i) => (i % 2 ? <mark key={i}>{x.slice(1, -1).split('/')[0]}</mark> : x))}</p>}</div>}

    {(q.kind === 'short' || q.kind === 'cloze') && <div class="row wrap"><Switch v={!!q.typo} on={typo => s({ typo })} label="Terima salah ketik kecil" /><Switch v={!!q.caseSensitive} on={caseSensitive => s({ caseSensitive })} label="Bedakan huruf besar dan kecil" /></div>}

    {!more ? <button type="button" class="btn sm ghost" onClick={() => setMore(true)}><Icon n="plus" s={18} />Gambar dan umpan balik</button> :
      <div class="more"><div class="two"><Field label="Umpan balik bila benar"><Area v={q.fbOk} on={(fbOk: string) => s({ fbOk })} placeholder="Tepat! ..." /></Field><Field label="Umpan balik bila salah"><Area v={q.fbNo} on={(fbNo: string) => s({ fbNo })} placeholder="Coba ingat lagi ..." /></Field></div>
        <ImagePick small v={q.image} on={image => s({ image })} label="Tambah gambar soal" /></div>}
  </div>;
}

export function QuizEditor({ d, on }: { d: QuizData; on: On<any> }) {
  const [open, setOpen] = useState<string | null>(d.questions[0]?.id || null);
  const qs = (questions: Question[]) => on({ ...d, questions });
  const add = (k: Question['kind']) => { const q = newQuestion(k); qs([...d.questions, q]); setOpen(q.id); };
  return <div class="stack">
    {d.questions.map((q, i) => { const is = open === q.id, sum = plain(q.kind === 'cloze' ? q.cloze.replace(/\*/g, '') : q.text);
      return <section key={q.id} class={'item' + (is ? ' open' : '')}>
        <header><button type="button" class="item-h" aria-expanded={is} onClick={() => setOpen(is ? null : q.id)}><b class="n">{i + 1}</b><span class="t">{sum || 'Soal baru'}</span><span class="k">{kindName(q.kind)}</span><Icon n={is ? 'up' : 'down'} /></button>
          <Acts what={`soal ${i + 1}`} i={i} n={d.questions.length} move={x => qs(move(d.questions, i, x))} del={() => qs(d.questions.filter(x => x !== q))}
            dup={() => { const c = structuredClone(q); c.id = uid(); c.options.forEach(o => (o.id = uid())); qs([...d.questions.slice(0, i + 1), c, ...d.questions.slice(i + 1)]); setOpen(c.id); }} /></header>
        {is && <div class="item-b"><QuestionForm q={q} on={n => qs(d.questions.map(x => (x.id === q.id ? n : x)))} /></div>}
      </section>; })}
    <div class="adder"><span>{d.questions.length ? 'Tambah soal' : 'Mulai dengan soal pertama'}</span>{QK.map(([k, t]) => <button key={k} type="button" class="btn" onClick={() => add(k)}><Icon n="plus" s={18} />{t}</button>)}</div>
  </div>;
}

export function QuizSettings({ d, on, inBook }: { d: QuizData; on: On<any>; inBook?: boolean }) {
  const s = (p: Partial<QuizData>) => on({ ...d, ...p });
  return <div class="set">
    <div class="fld"><span>Pengantar kuis</span><Rich v={d.intro} on={intro => s({ intro })} label="Pengantar kuis" ph="Opsional. Tampil sebelum soal pertama." /></div>
    <Field label={`Nilai lulus: ${d.pass}%`} class="narrow"><input type="range" min={0} max={100} step={5} value={d.pass} onInput={e => s({ pass: +e.currentTarget.value })} /></Field>
    <div class="sws"><Switch v={d.random} on={random => s({ random })} label="Acak urutan soal" /><Switch v={d.shuffle} on={shuffle => s({ shuffle })} label="Acak urutan pilihan jawaban" />
      <Switch v={d.retry} on={retry => s({ retry })} label="Siswa boleh mengulang" /><Switch v={d.solution} on={solution => s({ solution })} label="Siswa boleh melihat jawaban benar" /></div>
    <div class="two"><Field label="Pesan bila lulus"><Area v={d.fbPass} on={(fbPass: string) => s({ fbPass })} /></Field><Field label="Pesan bila belum lulus"><Area v={d.fbFail} on={(fbFail: string) => s({ fbFail })} /></Field></div>
    {!inBook && <p class="note">Setiap soal bernilai 1 poin. Pada isian rumpang, setiap kolom bernilai 1 poin. Aturan ini berasal dari H5P.</p>}
  </div>;
}
