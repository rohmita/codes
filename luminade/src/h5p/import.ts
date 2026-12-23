import { strFromU8, unzipSync } from 'fflate';
import type { Block, Img, Project, Question } from '../types';
import { clean, plain, readImage, uid, isEmpty } from '../util';
import { blank, newQuestion } from '../model';

/** Reads an .h5p made anywhere back into an editable project. What Luminade has no form for is named in `lost`. */
export async function readH5P(buf: Uint8Array): Promise<{ project: Project; lost: string[] }> {
  let z: Record<string, Uint8Array>;
  try { z = unzipSync(buf, { filter: f => f.name === 'h5p.json' || f.name.startsWith('content/') && f.originalSize < 60_000_000 }); }
  catch { throw new Error('Berkas .h5p tidak bisa dibuka. Berkasnya mungkin rusak.'); }
  if (!z['h5p.json'] || !z['content/content.json']) throw new Error('Isi berkas .h5p tidak lengkap.');
  const meta = JSON.parse(strFromU8(z['h5p.json'])), c = JSON.parse(strFromU8(z['content/content.json']));
  const lost = new Set<string>();
  const name = (l?: string) => (l || '').split(' ')[0];
  const dec = (s: any) => plain(String(s ?? ''));

  const img = async (f: any, alt = ''): Promise<Img | undefined> => {
    if (!f?.path) return undefined;
    const b = z['content/' + f.path];
    if (!b) { lost.add('gambar dari alamat web'); return undefined; }
    const x = f.path.split('.').pop().toLowerCase();
    const mime = x === 'jpg' ? 'image/jpeg' : x === 'svg' ? 'image/svg+xml' : 'image/' + x;
    try { return { ...(await readImage(new Blob([b as any], { type: mime }))), alt: dec(alt) }; } catch { lost.add('gambar yang tidak terbaca'); return undefined; }
  };
  const media = async (m: any) => {
    const t = m?.type?.library ? m.type : m?.library ? m : null;
    if (!t) return undefined;
    if (name(t.library) === 'H5P.Image') return img(t.params?.file, t.params?.alt);
    lost.add('video atau audio pada soal'); return undefined;
  };
  const vurl = (src: any) => {
    const p = src?.[0]?.path || '';
    if (/^https?:/i.test(p)) return p;
    if (p) lost.add('berkas video di dalam paket (unggah ke YouTube atau server lain, lalu isi alamatnya)');
    return '';
  };
  const fb = (r: any) => {
    const l = Array.isArray(r) ? r : r?.overallFeedback;
    if (!Array.isArray(l) || !l.length) return {};
    return { fbOk: dec(l.at(-1)?.feedback), fbNo: l.length > 1 ? dec(l[0]?.feedback) : '' };
  };

  const ques = async (s: any): Promise<Question[]> => {
    const p = s.params || {}, n = name(s.library);
    if (n === 'H5P.MultiChoice') {
      const q = newQuestion('mc');
      q.text = clean(p.question, 'inline'); q.image = await media(p.media);
      q.options = (p.answers || []).map((a: any) => ({ id: uid(), text: clean(a.text, 'line'), ok: !!a.correct, fb: dec(a.tipsAndFeedback?.chosenFeedback) }));
      return [Object.assign(q, fb(p.overallFeedback))];
    }
    if (n === 'H5P.TrueFalse') {
      const q = newQuestion('tf');
      q.text = clean(p.question, 'inline'); q.image = await media(p.media); q.answer = String(p.correct) === 'true';
      q.fbOk = dec(p.behaviour?.feedbackOnCorrect); q.fbNo = dec(p.behaviour?.feedbackOnWrong);
      return [q];
    }
    if (n === 'H5P.Blanks') {
      const lines: string[] = (p.questions || []).map((x: string) => dec(x.replace(/&#42;/g, '＊')));
      const solo = lines.length === 1 && lines[0].match(/^\*([^*]+)\*$/);
      const raw = solo && (p.questions[0] as string).replace(/<[^>]+>/g, '').trim().slice(1, -1).split(':')[0];
      const q = newQuestion(solo ? 'short' : 'cloze');
      q.text = clean(p.text, 'inline'); q.image = await media(p.media);
      if (raw) q.answers = raw.split('/').map(dec); else q.cloze = lines.map(l => l.replace(/\*([^*:]+):[^*]*\*/g, (m, a) => { if (/^\d/.test(a)) return m; lost.add('petunjuk pada isian'); return `*${a}*`; })).join('\n');
      q.caseSensitive = !!p.behaviour?.caseSensitive; q.typo = !!p.behaviour?.acceptSpellingErrors;
      return [Object.assign(q, fb(p.overallFeedback))];
    }
    if (n === 'H5P.SingleChoiceSet') return (p.choices || []).filter((x: any) => x.question).map((x: any) => {
      const q = newQuestion('mc'); q.text = clean(x.question, 'inline');
      q.options = x.answers.map((a: string, i: number) => ({ id: uid(), text: clean(a, 'line'), ok: i === 0 })); return q;
    });
    lost.add(s.metadata?.contentType || n); return [];
  };
  const all = async (l: any[]) => { const o: Question[] = []; for (const s of l || []) o.push(...await ques(s)); return o; };

  const quiz = async (p: any) => {
    const d = blank('quiz').data, r = p.endGame?.overallFeedback;
    return { ...d, intro: p.introPage?.showIntroPage ? clean(p.introPage.introduction, 'inline') : '', questions: await all(p.questions), pass: p.passPercentage ?? 50, random: !!p.randomQuestions,
      retry: p.override?.retryButton !== 'off', solution: p.override?.showSolutionButton !== 'off', shuffle: p.questions?.[0]?.params?.behaviour?.randomAnswers ?? true,
      fbPass: dec(r?.at?.(-1)?.feedback), fbFail: r?.length > 1 ? dec(r[0].feedback) : '' };
  };
  const txt = (h: string) => plain((h || '').replace(/<br[^>]*>|<\/p>\s*<p[^>]*>/g, '\u2028')).replace(/\s*\u2028\s*/g, '\n');
  const cards = async (p: any) => {
    const l = []; for (const c of p.dialogs || []) { if (c.audio) lost.add('audio pada kartu'); l.push({ id: uid(), front: txt(c.text), back: txt(c.answer), image: await img(c.image, c.imageAltText), tip: dec(c.tips?.front) }); }
    return { desc: clean(p.description, 'inline'), cards: l, mode: p.mode === 'repetition' ? 'repetition' : 'normal', random: !!p.behaviour?.randomCards };
  };
  const hotspot = async (p: any) => {
    const spots = [];
    for (const s of p.hotspots || []) {
      const o: any = { id: uid(), x: +s.position?.x || 50, y: +s.position?.y || 50, title: dec(s.header), text: '' };
      for (const a of s.content || []) {
        const n = name(a.library);
        if (n === 'H5P.Text' || n === 'H5P.AdvancedText') o.text += clean(a.params?.text, 'full');
        else if (n === 'H5P.Image' && !o.image) o.image = await img(a.params?.file, a.params?.alt);
        else if (n === 'H5P.Video' && !o.video) o.video = vurl(a.params?.sources);
        else lost.add(n);
      }
      spots.push(o);
    }
    return { image: await img(p.image, p.backgroundImageAltText), color: p.globalColor || p.color || '#3447B8', icon: p.globalIcon || p.icon || 'plus', spots };
  };
  const ivideo = async (p: any) => {
    const v = p.interactiveVideo || {}, items = [];
    if (v.summary?.task?.params?.summaries?.some((s: any) => s.summary?.some((x: string) => !isEmpty(x)))) lost.add('rangkuman di akhir video');
    if (v.assets?.bookmarks?.length) lost.add('penanda bab video');
    for (const i of v.assets?.interactions || []) {
      const n = name(i.action?.library), a = i.action?.params || {};
      const base: any = { id: uid(), t: Math.round(i.duration?.from || 0), dur: Math.max(1, Math.round((i.duration?.to || 0) - (i.duration?.from || 0))), x: i.x ?? 40, y: i.y ?? 40, label: dec(i.label), text: '', pause: !!i.pause, require: !!i.adaptivity?.requireCompletion, poster: i.displayType === 'poster', to: 0 };
      if (n === 'H5P.Text') items.push({ ...base, kind: 'text', text: clean(a.text, 'full') });
      else if (n === 'H5P.Image') items.push({ ...base, kind: 'image', image: await img(a.file, a.alt) });
      else if (n === 'H5P.GoToQuestion') { if (a.choices?.length > 1) lost.add('pilihan lompatan kedua dan seterusnya'); items.push({ ...base, kind: 'jump', text: dec(a.text), label: dec(a.choices?.[0]?.text), to: a.choices?.[0]?.goTo || 0 }); }
      else for (const q of i.action ? await ques(i.action) : []) items.push({ ...base, kind: 'question', q });
    }
    return { url: vurl(v.video?.files), duration: v.assets?.endscreens?.[0]?.time || 0, noSkip: p.override?.preventSkippingMode === 'forward' || p.override?.preventSkippingMode === 'both' || !!p.override?.preventSkipping, items };
  };
  const block = async (s: any): Promise<Block[]> => {
    const n = name(s?.library), p = s?.params || {}, title = s?.metadata?.title || '';
    const b = (kind: Block['kind'], data: any): Block[] => [{ id: uid(), kind, data }];
    if (n === 'H5P.AdvancedText' || n === 'H5P.Text') return b('text', { text: clean(p.text, 'full') });
    if (n === 'H5P.Image') return b('image', { image: await img(p.file, p.alt) });
    if (n === 'H5P.Video') return b('video', { title, url: vurl(p.sources) });
    if (n === 'H5P.Accordion') return b('accordion', { title, panels: (p.panels || []).map((x: any) => ({ id: uid(), title: dec(x.title), text: clean(x.content?.params?.text, 'full') })) });
    if (n === 'H5P.QuestionSet') return b('quiz', { ...await quiz(p), title });
    if (n === 'H5P.Dialogcards') return b('cards', { ...await cards(p), title });
    if (n === 'H5P.ImageHotspots') return b('hotspot', { ...await hotspot(p), title });
    if (n === 'H5P.InteractiveVideo') return b('ivideo', { ...await ivideo(p), title });
    return (await ques(s)).map(q => ({ id: uid(), kind: 'question' as const, data: q }));
  };
  const column = async (p: any) => { const o: Block[] = []; for (const x of p?.content || []) if (x.content) o.push(...await block(x.content)); return o; };

  const m = meta.mainLibrary;
  let pr: Project;
  const make = (k: Project['kind'], data: any) => ({ ...blank(k), data });
  if (m === 'H5P.QuestionSet') pr = make('quiz', await quiz(c));
  else if (m === 'H5P.Dialogcards') pr = make('cards', await cards(c));
  else if (m === 'H5P.ImageHotspots') pr = make('hotspot', await hotspot(c));
  else if (m === 'H5P.InteractiveVideo') pr = make('video', await ivideo(c));
  else if (m === 'H5P.InteractiveBook') {
    const pages = []; for (const x of c.chapters || []) { const s = x.library ? x : x.chapter; pages.push({ id: uid(), title: s?.metadata?.title || '', blocks: await column(s?.params) }); }
    const cm = c.bookCover?.coverMedium;
    pr = make('book', { cover: { on: !!c.showCoverPage, text: clean((c.bookCover?.coverDescription || '').replace(/^<p[^>]*><strong>[^<]*<\/strong><\/p>/, ''), 'full'), image: name(cm?.library) === 'H5P.Image' ? await img(cm.params?.file, cm.params?.alt) : undefined }, pages, color: c.behaviour?.baseColor || '#3447B8', summary: c.behaviour?.displaySummary !== false });
  } else if (m === 'H5P.Column') pr = make('book', { ...blank('book').data, pages: [{ id: uid(), title: meta.title, blocks: await column(c) }] });
  else {
    const q = await ques({ library: m, params: c });
    if (!q.length) throw new Error(`Jenis konten ${m} belum bisa diedit di Luminade.`);
    pr = make('quiz', { ...blank('quiz').data, questions: q });
  }
  pr.title = plain(meta.title || 'Konten impor'); pr.author = meta.authors?.[0]?.name || ''; pr.lang = meta.defaultLanguage === 'en' ? 'en' : 'id';
  if (['U', 'C', 'CC BY', 'CC BY-SA', 'CC BY-NC', 'CC BY-NC-SA', 'CC0 1.0'].includes(meta.license)) pr.license = meta.license;
  return { project: pr, lost: [...lost].filter(Boolean) };
}
