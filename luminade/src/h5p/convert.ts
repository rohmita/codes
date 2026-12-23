import type { Project, Question, Target, Img, QuizData, CardsData, HotspotData, VideoData, BookData, Block, VideoItem } from '../types';
import { clean, esc, flattenScripts, isEmpty, plain, uid, videoMime } from '../util';
import { LibSet, toDir, toLib } from './libs';
import { ID } from './id';

export interface Built {
  main: string;
  params: any;
  libs: string[];
  files: Record<string, Uint8Array>;
  set: LibSet;
}

/** Turns a Luminade project into H5P content for the library versions of `target`. */
export function build(p: Project, target: Target): Built {
  const set = new LibSet(target);
  const used = new Set<string>();
  const files: Record<string, Uint8Array> = {};
  const seen = new Map<string, string>();
  const tr = (s: string) => (p.lang === 'id' && ID[s]) || s;

  const image = (im: Img) => {
    let path = seen.get(im.src);
    if (!path) {
      const m = im.src.match(/^data:image\/(\w+)[^,]*;base64,(.*)$/s);
      if (!m) throw new Error('Ada gambar yang rusak. Pilih ulang gambarnya.');
      const bin = atob(m[2]), b = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
      path = `images/file-${uid().slice(0, 13).replace('-', '')}.${m[1] === 'jpeg' ? 'jpg' : m[1]}`;
      files[path] = b; seen.set(im.src, path);
    }
    const ext = path.split('.').pop();
    return { path, mime: 'image/' + (ext === 'jpg' ? 'jpeg' : ext), copyright: { license: 'U' }, width: im.w || 800, height: im.h || 600 };
  };
  const video = (url: string) => [{ path: url.trim(), mime: videoMime(url), copyright: { license: 'U' } }];

  /** Fills what the author did not set with the library's own default, as H5P's editor does. */
  const fill = (fields: any[], v: any): any => {
    for (const f of fields) {
      if (f.type === 'group') {
        if (f.fields.length === 1 && !f.isSubContent) {
          const inner: any = v[f.name] === undefined ? {} : { [f.fields[0].name]: v[f.name] };
          fill(f.fields, inner);
          if (inner[f.fields[0].name] !== undefined) v[f.name] = inner[f.fields[0].name];
        } else { v[f.name] = fill(f.fields, v[f.name] || {}); }
      } else if (f.type === 'list') {
        if (Array.isArray(v[f.name])) v[f.name] = v[f.name].map((x: any) =>
          f.field.type === 'group' && f.field.fields.length > 1 ? fill(f.field.fields, x) : x);
      } else if (v[f.name] === undefined && f.default !== undefined && f.type !== 'library') {
        v[f.name] = typeof f.default === 'string' && f.type === 'text' ? tr(f.default) : structuredClone(f.default);
      }
    }
    return v;
  };

  const sub = (name: string, params: any, title = '') => {
    const dir = set.dir(name); used.add(dir);
    return {
      library: toLib(dir), params: fill(set.semantics(dir), params), subContentId: uid(),
      metadata: { contentType: set.json(dir, 'library.json').title, license: 'U', title: title || set.json(dir, 'library.json').title },
    };
  };

  const block = (html: string, mode: 'full' | 'inline' = 'inline') => {
    const h = clean(html, mode);
    return !h ? '' : /^<(p|h2|h3|ul|ol)[ >]/.test(h) ? h : `<p>${h}</p>`;
  };
  const div = (html: string) => `<div>${clean(html, 'line')}</div>`;
  const rich = (html: string) => flattenScripts(block(html, 'full'));
  const imageSub = (im: Img) => {
    const alt = (im.alt || '').trim();
    return sub('H5P.Image', { file: image(im), decorative: !alt, ...(alt ? { alt } : {}) }, alt || 'Gambar');
  };
  const ranges = (no?: string, ok?: string) => {
    if (!no && !ok) return [{ from: 0, to: 100 }];
    return [{ from: 0, to: 99, feedback: no || '' }, { from: 100, to: 100, feedback: ok || '' }];
  };

  const question = (q: Question, o: { shuffle?: boolean; retry?: boolean; solution?: boolean } = {}) => {
    const behaviour: any = { enableRetry: o.retry ?? true, enableSolutionsButton: o.solution ?? true };
    const media: any = q.image ? { type: imageSub(q.image), disableImageZooming: false } : { disableImageZooming: false };
    const title = plain(q.kind === 'cloze' && isEmpty(q.text) ? q.cloze.replace(/\*/g, '') : q.text).slice(0, 80) || 'Soal';
    if (q.kind === 'mc') {
      const right = q.options.filter(x => x.ok).length;
      return sub('H5P.MultiChoice', {
        media, question: block(q.text),
        answers: q.options.filter(x => !isEmpty(x.text)).map(x => ({
          text: div(x.text), correct: x.ok,
          tipsAndFeedback: { tip: '', chosenFeedback: x.fb ? `<div>${esc(x.fb)}</div>` : '', notChosenFeedback: '' },
        })),
        overallFeedback: ranges(q.fbNo, q.fbOk),
        behaviour: { ...behaviour, type: right > 1 ? 'multi' : 'single', singlePoint: true, randomAnswers: o.shuffle ?? true },
      }, title);
    }
    if (q.kind === 'tf') return sub('H5P.TrueFalse', {
      media, question: block(q.text), correct: q.answer ? 'true' : 'false',
      behaviour: { ...behaviour, ...(q.fbOk ? { feedbackOnCorrect: q.fbOk } : {}), ...(q.fbNo ? { feedbackOnWrong: q.fbNo } : {}) },
    }, title);
    const lines = q.kind === 'short'
      ? [`<p>*${q.answers.filter(a => a.trim()).map(literal).join('/')}*</p>`]
      : [clozeHtml(q.cloze)];
    return sub('H5P.Blanks', {
      media, text: block(q.text) || `<p>${tr('Fill in the missing words')}</p>`, questions: lines,
      overallFeedback: ranges(q.fbNo, q.fbOk),
      behaviour: { ...behaviour, caseSensitive: !!q.caseSensitive, acceptSpellingErrors: !!q.typo },
    }, title);
  };

  const quiz = (d: QuizData, title: string) => sub('H5P.QuestionSet', {
    introPage: isEmpty(d.intro) ? { showIntroPage: false } : { showIntroPage: true, title, introduction: block(d.intro) },
    progressType: d.questions.length > 15 ? 'textual' : 'dots', passPercentage: d.pass,
    questions: d.questions.map(q => question(q, { shuffle: d.shuffle, retry: d.retry, solution: d.solution })),
    randomQuestions: d.random,
    endGame: {
      showResultPage: true, showSolutionButton: d.solution, showRetryButton: d.retry, showAnimations: false, skippable: false,
      overallFeedback: d.fbPass || d.fbFail
        ? d.pass > 0 ? [{ from: 0, to: d.pass - 1, feedback: d.fbFail }, { from: d.pass, to: 100, feedback: d.fbPass }] : [{ from: 0, to: 100, feedback: d.fbPass }]
        : [{ from: 0, to: 100 }],
    },
    override: { checkButton: true, showSolutionButton: d.solution ? 'on' : 'off', retryButton: d.retry ? 'on' : 'off' },
  }, title);

  const cards = (d: CardsData, title: string) => sub('H5P.Dialogcards', {
    title: `<p>${esc(title)}</p>`, mode: d.mode, description: block(d.desc),
    dialogs: d.cards.map(c => ({
      text: `<p style="text-align: center;">${esc(c.front).replace(/\n/g, '<br>')}</p>`, answer: `<p style="text-align: center;">${esc(c.back).replace(/\n/g, '<br>')}</p>`,
      ...(c.image ? { image: image(c.image), imageAltText: c.image.alt || '' } : {}),
      tips: c.tip ? { front: c.tip } : {},
    })),
    behaviour: { enableRetry: true, disableBackwardsNavigation: false, scaleTextNotCard: false, randomCards: d.random, maxProficiency: 5, quickProgression: false },
  }, title);

  const hotspot = (d: HotspotData, title: string) => sub('H5P.ImageHotspots', {
    image: image(d.image!), backgroundImageAltText: d.image!.alt || '',
    ...(set.target === 'new' ? { globalIconType: 'icon', globalIcon: d.icon, globalColor: d.color } : { iconType: 'icon', icon: d.icon, color: d.color }),
    hotspots: d.spots.map(s => ({
      position: { x: +s.x.toFixed(2), y: +s.y.toFixed(2), legacyPositioning: false }, ...(set.target === 'new' ? { hotspotIconType: 'default' } : {}),
      alwaysFullscreen: false, header: s.title,
      content: [
        ...(isEmpty(s.text) ? [] : [sub('H5P.Text', { text: rich(s.text) }, s.title)]),
        ...(s.image ? [imageSub(s.image)] : []),
        ...(s.video ? [sub('H5P.Video', { sources: video(s.video) }, s.title)] : []),
      ],
    })),
  }, title);

  const vitem = (i: VideoItem, dur: number) => {
    const isQ = i.kind === 'question', jump = i.kind === 'jump';
    const to = dur ? Math.min(i.t + Math.max(1, i.dur), Math.max(i.t + 0.5, Math.floor(dur))) : i.t + Math.max(1, i.dur);
    const poster = i.poster && !isQ && !jump;
    const label = i.label || (isQ ? plain(i.q!.text).slice(0, 60) : '');
    const action = isQ ? question(i.q!) : i.kind === 'image' ? imageSub(i.image!) : jump
      ? sub('H5P.GoToQuestion', {
          text: plain(i.text) || i.label || 'Lanjut ke bagian mana?',
          choices: [{ text: i.label || 'Lompat', goTo: i.to }], continueButtonLabel: tr('Continue'),
        }, label)
      : sub('H5P.Text', { text: rich(i.text) }, label);
    const size = poster ? (i.kind === 'image' ? { width: 14, height: +(14 * ((i.image!.h || 3) / (i.image!.w || 4))).toFixed(2) } : { width: 16, height: 6 }) : { width: 10, height: 10 };
    return {
      x: +i.x.toFixed(2), y: +i.y.toFixed(2), ...size,
      duration: { from: i.t, to }, pause: i.pause || i.require, displayType: poster ? 'poster' : 'button', buttonOnMobile: poster,
      label: !poster && label ? `<p>${esc(label)}</p>` : '', libraryTitle: action.metadata.contentType, action,
      adaptivity: {
        correct: { allowOptOut: false, message: '' }, wrong: { allowOptOut: false, message: '' },
        requireCompletion: isQ && i.require,
      },
      visuals: { backgroundColor: 'rgb(255, 255, 255)', boxShadow: true },
      goto: { url: { protocol: 'http://' }, visualize: false, type: '' },
    };
  };
  const ivideo = (d: VideoData, title: string) => {
    const items = d.items.slice().sort((a, b) => a.t - b.t);
    const asks = items.some(i => i.kind === 'question');
    const end = d.duration ? Math.floor(d.duration) : 0;
    const summary = sub('H5P.Summary', {}, 'Rangkuman');
    return sub('H5P.InteractiveVideo', {
      interactiveVideo: {
        video: { files: video(d.url), startScreenOptions: { title, hideStartTitle: false }, textTracks: { videoTrack: [] } },
        assets: {
          interactions: items.map(i => vitem(i, d.duration)), bookmarks: [],
          endscreens: asks && end ? [{ time: end, label: `${Math.floor(end / 60)}:${String(end % 60).padStart(2, '0')} ${tr('Submit screen')}` }] : [],
        },
        summary: { task: summary, displayAt: 3 },
      },
      override: { autoplay: false, loop: false, showBookmarksmenuOnLoad: false, showRewind10: true, preventSkippingMode: d.noSkip ? 'forward' : 'none', deactivateSound: false },
    }, title);
  };

  const bookBlock = (b: Block, n: number) => {
    const d = b.data, name = d.title || `Bagian ${n + 1}`;
    switch (b.kind) {
      case 'text': return sub('H5P.AdvancedText', { text: rich(d.text) }, plain(d.text).slice(0, 60) || 'Teks');
      case 'image': return imageSub(d.image);
      case 'video': return sub('H5P.Video', { sources: video(d.url) }, name);
      case 'accordion': return sub('H5P.Accordion', {
        panels: d.panels.map((x: any) => ({ title: x.title, content: sub('H5P.AdvancedText', { text: rich(x.text) }, x.title) })),
      }, name);
      case 'question': return question(d);
      case 'quiz': return quiz(d, d.title || 'Kuis');
      case 'cards': return cards(d, d.title || 'Flashcards');
      case 'hotspot': return hotspot(d, d.title || 'Image Hotspot');
      case 'ivideo': return ivideo(d, d.title || 'Video Interaktif');
    }
  };
  const book = (d: BookData, title: string) => sub('H5P.InteractiveBook', {
    showCoverPage: d.cover.on,
    bookCover: d.cover.on ? {
      coverDescription: flattenScripts(block(d.cover.text, 'full')),
      ...(d.cover.image ? { coverMedium: imageSub(d.cover.image) } : {}),
    } : { coverDescription: '' },
    chapters: d.pages.map((pg, i) => sub('H5P.Column', {
      content: pg.blocks.map((b, n) => ({ content: bookBlock(b, n), useSeparator: 'auto' })),
    }, pg.title || `Halaman ${i + 1}`)),
    behaviour: { baseColor: d.color, defaultTableOfContents: true, progressIndicators: true, progressAuto: true, displaySummary: d.summary, enableRetry: true },
  }, title);

  const title = p.title.trim() || 'Tanpa judul';
  const r = p.kind === 'quiz' ? quiz(p.data, title) : p.kind === 'cards' ? cards(p.data, title) : p.kind === 'hotspot' ? hotspot(p.data, title)
    : p.kind === 'video' ? ivideo(p.data, title) : book(p.data, title);
  return { main: r.library, params: r.params, libs: [...used, toDir(r.library)], files, set };
}

/** "/", ":" and "*" are syntax inside a blank. As entities they pass H5P's split and are decoded after it. */
const literal = (s: string) => esc(s.trim()).replace(/\*/g, '&#42;').replace(/\//g, '&#47;').replace(/:/g, '&#58;');
export const clozeHtml = (t: string) => t.split(/\n+/).filter(x => x.trim()).map(line =>
  '<p>' + line.split(/(\*[^*]+\*)/).map((x, i) => (i % 2 ? '*' + x.slice(1, -1).split('/').map(literal).join('/') + '*' : esc(x).replace(/\*/g, '&#42;'))).join('') + '</p>').join('');

/** What stops or weakens a publish, in the author's words. */
export interface Issue { msg: string; hard: boolean }
export function check(p: Project): Issue[] {
  const out: Issue[] = [];
  const bad = (msg: string) => out.push({ msg, hard: true }), warn = (msg: string) => out.push({ msg, hard: false });
  const vid = (u: string, at: string) => { if (!/^https?:\/\/\S+/i.test(u || '')) bad(`${at}: alamat video belum diisi atau tidak diawali https://.`); };
  const alt = (im: Img | undefined, at: string) => { if (im && !im.alt?.trim()) warn(`${at}: gambar belum punya keterangan untuk pembaca layar.`); };
  const ques = (q: Question, at: string) => {
    if (q.kind !== 'cloze' && isEmpty(q.text)) bad(`${at}: pertanyaan masih kosong.`);
    if (q.kind === 'mc') {
      const o = q.options.filter(x => !isEmpty(x.text));
      if (o.length < 2) bad(`${at}: isi setidaknya dua pilihan jawaban.`);
      if (!o.some(x => x.ok)) bad(`${at}: tandai jawaban yang benar.`);
    }
    if (q.kind === 'short' && !q.answers.some(a => a.trim())) bad(`${at}: isi jawaban yang diterima.`);
    if (q.kind === 'cloze' && !/\*[^*\n]+\*/.test(q.cloze)) bad(`${at}: tandai kata yang dikosongkan.`);
    alt(q.image, at);
  };
  const quiz = (d: QuizData, at: string) => { if (!d.questions.length) bad(`${at}belum ada soal.`); d.questions.forEach((q, i) => ques(q, `${at}soal ${i + 1}`)); };
  const cards = (d: CardsData, at: string) => {
    if (!d.cards.length) bad(`${at}belum ada kartu.`);
    d.cards.forEach((c, i) => { if (!c.front.trim() && !c.image || !c.back.trim()) bad(`${at}kartu ${i + 1}: lengkapi sisi depan dan belakang.`); alt(c.image, `${at}kartu ${i + 1}`); });
  };
  const hot = (d: HotspotData, at: string) => {
    if (!d.image) bad(`${at}gambar belum dipilih.`); else alt(d.image, `${at}gambar utama`);
    if (!d.spots.length) bad(`${at}belum ada titik pada gambar.`);
    d.spots.forEach((s, i) => {
      if (isEmpty(s.text) && !s.image && !s.video) bad(`${at}titik ${i + 1}: isi penjelasannya.`);
      if (s.video) vid(s.video, `${at}titik ${i + 1}`);
      alt(s.image, `${at}titik ${i + 1}`);
    });
  };
  const iv = (d: VideoData, at: string) => {
    vid(d.url, `${at}video`);
    if (!d.items.length) warn(`${at}belum ada interaksi pada video.`);
    if (!d.duration && d.items.some(i => i.kind === 'question')) warn(`${at}durasi video belum diketahui, jadi layar pengiriman nilai tidak dibuat. Isi durasi di bawah video.`);
    d.items.forEach((i, n) => {
      const w = `${at}interaksi ${n + 1}`;
      if (i.kind === 'question') ques(i.q!, w);
      if (i.kind === 'text' && isEmpty(i.text)) bad(`${w}: teks masih kosong.`);
      if (i.kind === 'image') { if (!i.image) bad(`${w}: gambar belum dipilih.`); else alt(i.image, w); }
      if (d.duration && i.t >= Math.floor(d.duration)) bad(`${w}: waktunya melewati akhir video.`);
      if (d.duration && i.kind === 'jump' && i.to >= d.duration) bad(`${w}: tujuan lompatan melewati akhir video.`);
    });
  };
  if (!p.title.trim()) bad('judul belum diisi.');
  if (p.kind === 'quiz') quiz(p.data, ''); else if (p.kind === 'cards') cards(p.data, ''); else if (p.kind === 'hotspot') hot(p.data, ''); else if (p.kind === 'video') iv(p.data, '');
  else {
    const d: BookData = p.data;
    if (!d.pages.length) bad('buku belum punya halaman.');
    alt(d.cover.on ? d.cover.image : undefined, 'sampul');
    d.pages.forEach((pg, i) => {
      if (!pg.title.trim()) warn(`halaman ${i + 1}: judul halaman belum diisi.`);
      if (!pg.blocks.length) bad(`halaman ${i + 1} masih kosong.`);
      pg.blocks.forEach((b, n) => {
        const at = `halaman ${i + 1}, bagian ${n + 1}`, pre = at + ': ';
        if (b.kind === 'text' && isEmpty(b.data.text)) bad(`${at}: teks masih kosong.`);
        if (b.kind === 'image') { if (!b.data.image) bad(`${at}: gambar belum dipilih.`); else alt(b.data.image, at); }
        if (b.kind === 'video') vid(b.data.url, at);
        if (b.kind === 'accordion') { if (!b.data.panels.length) bad(`${at}: belum ada panel.`); b.data.panels.forEach((x: any, k: number) => { if (!x.title.trim() || isEmpty(x.text)) bad(`${pre}panel ${k + 1}: lengkapi judul dan isi.`); }); }
        if (b.kind === 'question') ques(b.data, at);
        if (b.kind === 'quiz') quiz(b.data, pre);
        if (b.kind === 'cards') cards(b.data, pre);
        if (b.kind === 'hotspot') hot(b.data, pre);
        if (b.kind === 'ivideo') iv(b.data, pre);
      });
    });
  }
  return out.map(x => ({ ...x, msg: x.msg[0].toUpperCase() + x.msg.slice(1) })).sort((a, b) => +b.hard - +a.hard);
}
