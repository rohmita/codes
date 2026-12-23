import { useMemo, useState } from 'preact/hooks';
import type { Project, Target } from './types';
import { check } from './h5p/convert';
import { makeH5P } from './h5p/package';
import { renderPage } from './h5p/render';
import { download, slug } from './util';
import { Dialog, Field, Icon, Text, useShell } from './ui';
import { pref } from './store';

const later = () => new Promise(r => setTimeout(r, 60));
export const exportJSON = (ps: Project[], name: string) => download(new Blob([JSON.stringify({ app: 'luminade', version: 1, projects: ps })], { type: 'application/json' }), name + '.luminade.json');

export function Preview({ p, onClose }: { p: Project; onClose(): void }) {
  const [w, setW] = useState('100%');
  const bad = useMemo(() => check(p).filter(i => i.hard), [p]);
  const html = useMemo(() => { if (bad.length) return ''; try { return renderPage(p); } catch (e: any) { bad.push({ msg: e.message, hard: true }); return ''; } }, [p]);
  return <Dialog wide="full" title={`Pratinjau: ${p.title || 'Tanpa judul'}`} onClose={onClose}>
    {bad.length ? <Issues list={bad} lead="Lengkapi bagian berikut untuk melihat pratinjau." /> : <><div class="pv-bar"><span>Tampilan ini memakai pemutar H5P yang sama dengan Moodle.</span><div class="seg"><button aria-pressed={w === '100%'} onClick={() => setW('100%')}>Komputer</button><button aria-pressed={w === '390px'} onClick={() => setW('390px')}>Ponsel</button></div></div><div class="pv"><iframe title="Pratinjau konten" srcdoc={html} style={{ width: w }} allow="fullscreen; autoplay" allowFullScreen referrerpolicy="strict-origin-when-cross-origin" /></div></>}
  </Dialog>;
}
const Issues = ({ list, lead }: { list: { msg: string; hard: boolean }[]; lead: string }) => <div class="iss" role="alert"><p><Icon n="warn" />{lead}</p><ul>{list.slice(0, 12).map((i, k) => <li key={k}>{i.msg}</li>)}{list.length > 12 && <li>dan {list.length - 12} lainnya.</li>}</ul></div>;

export function Publish({ p, on, onClose, onPreview }: { p: Project; on(x: Partial<Project>): void; onClose(): void; onPreview(): void }) {
  const sh = useShell(), [target, setT] = useState<Target>((pref('target') as Target) || 'new'), [busy, setBusy] = useState(''), [done, setDone] = useState('');
  const issues = useMemo(() => check(p), [p]), hard = issues.filter(i => i.hard), soft = issues.filter(i => !i.hard);
  const setTarget = (t: Target) => { setT(t); pref('target', t); setDone(''); };
  const run = async (k: string, f: () => string | void) => { setBusy(k); await later(); try { const n = f(); if (n) setDone(n); } catch (e: any) { sh.toast(e.message || 'Berkas gagal dibuat.', true); } finally { setBusy(''); } };
  return <Dialog wide title="Terbitkan" onClose={onClose}>
    {hard.length > 0 && <Issues list={hard} lead="Lengkapi bagian berikut sebelum menerbitkan." />}
    {!hard.length && soft.length > 0 && <details class="iss soft"><summary><Icon n="warn" />{soft.length} saran perbaikan. Konten tetap bisa diterbitkan.</summary><ul>{soft.map((i, k) => <li key={k}>{i.msg}</li>)}</ul></details>}
    <section class="pub"><h3>Berkas H5P untuk Moodle</h3>
      <fieldset class="tgt"><legend>Versi Moodle Anda</legend>
        <label><input type="radio" name="tg" checked={target === 'new'} onChange={() => setTarget('new')} /><span><b>Terbaru</b><small>4.5.11, 5.0.7, 5.1.4, dan sesudahnya</small></span></label>
        <label><input type="radio" name="tg" checked={target === 'old'} onChange={() => setTarget('old')} /><span><b>Lebih lama</b><small>3.9 sampai sebelum versi di sebelah</small></span></label></fieldset>
      <div class="two"><Field label="Nama pembuat"><Text v={p.author} on={(author: string) => on({ author })} placeholder="Opsional" /></Field>
        <Field label="Lisensi"><select value={p.license} onChange={e => on({ license: e.currentTarget.value })}><option value="U">Tidak dicantumkan</option><option value="CC BY">CC BY 4.0</option><option value="CC BY-SA">CC BY-SA 4.0</option><option value="CC BY-NC">CC BY-NC 4.0</option><option value="CC BY-NC-SA">CC BY-NC-SA 4.0</option><option value="CC0 1.0">CC0 (domain publik)</option><option value="C">Hak cipta dilindungi</option></select></Field></div>
      <button class="btn pri big" disabled={!!hard.length || !!busy} onClick={() => run('h5p', () => { const b = makeH5P(p, target), n = slug(p.title) + '.h5p'; download(b, n); return `${n} (${(b.size / 1048576).toFixed(1).replace('.', ',')} MB) sudah diunduh.`; })}><Icon n="load" />{busy === 'h5p' ? 'Menyusun berkas' : 'Unduh .h5p'}</button>
      {done && <div class="okb" role="status"><b>{done}</b><ol><li>Di Moodle, buka mata kuliah atau kelas, lalu nyalakan mode edit.</li><li>Pilih "Tambah aktivitas atau sumber daya", lalu pilih "H5P".</li><li>Unggah berkasnya pada "Berkas paket", lalu simpan.</li></ol></div>}
      <p class="note">Bila Moodle menolak karena library belum terpasang, minta admin mengunggah berkas ini satu kali lewat "Kelola jenis konten H5P" (Manage H5P content types). Setelah itu guru bisa mengunggah sendiri.</p></section>
    <section class="pub alt"><h3>Bentuk lain</h3><div class="row wrap"><button class="btn" disabled={!!hard.length || !!busy} onClick={() => run('html', () => { download(new Blob([renderPage(p)], { type: 'text/html' }), slug(p.title) + '.html'); sh.toast('Halaman HTML sudah diunduh.'); })}>{busy === 'html' ? 'Menyusun halaman' : 'Unduh halaman HTML'}</button><button class="btn" onClick={() => { exportJSON([p], slug(p.title)); sh.toast('Cadangan sudah diunduh.'); }}>Unduh cadangan proyek</button><button class="btn ghost" onClick={onPreview}>Lihat pratinjau</button></div>
      <p class="note">Halaman HTML bisa dibuka siswa tanpa Moodle, tetapi nilainya tidak tersimpan. Kunci jawaban pada berkas H5P dan HTML dapat ditemukan oleh siswa yang membuka isi berkasnya, jadi gunakan untuk latihan, bukan ujian penting.</p></section>
  </Dialog>;
}
