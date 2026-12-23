import type { Kind, Project, Question, Card, Spot, VideoItem, Block, Page, Meta, Panel } from './types';
import { plain, uid } from './util';

export const KINDS: Record<Kind, { name: string; desc: string; unit: string }> = {
  book: { name: 'Interactive Book', desc: 'Buku berhalaman berisi teks, gambar, video, dan kuis', unit: 'halaman' },
  video: { name: 'Interactive Video', desc: 'Pertanyaan dan penjelasan pada detik tertentu', unit: 'interaksi' },
  quiz: { name: 'Kuis', desc: 'Pilihan ganda, benar/salah, dan isian dengan skor', unit: 'soal' },
  cards: { name: 'Flashcards', desc: 'Kartu depan dan belakang untuk hafalan', unit: 'kartu' },
  hotspot: { name: 'Image Hotspot', desc: 'Titik penjelasan pada gambar', unit: 'titik' },
};

export const newQuestion = (kind: Question['kind']): Question => ({
  id: uid(), kind, text: '', answer: true, answers: [''], cloze: '',
  options: kind === 'mc' ? [0, 1, 2, 3].map(i => ({ id: uid(), text: '', ok: i === 0 })) : [],
});
export const newCard = (front = '', back = ''): Card => ({ id: uid(), front, back });
export const newSpot = (x: number, y: number): Spot => ({ id: uid(), x, y, title: '', text: '' });
export const newPanel = (): Panel => ({ id: uid(), title: '', text: '' });
export const newPage = (title = ''): Page => ({ id: uid(), title, blocks: [] });
export const newItem = (kind: VideoItem['kind'], t: number, qk: Question['kind'] = 'mc'): VideoItem => ({
  id: uid(), kind, t: Math.floor(t), dur: 10, x: 42, y: 38, label: '', text: '', pause: kind !== 'image', require: false, poster: kind === 'image', to: 0,
  ...(kind === 'question' ? { q: newQuestion(qk) } : {}),
});
const quizData = () => ({ intro: '', questions: [] as Question[], pass: 70, random: false, shuffle: true, solution: true, retry: true, fbPass: '', fbFail: '' });
const cardsData = () => ({ desc: '', cards: [] as Card[], mode: 'normal', random: false });
const hotData = () => ({ image: undefined, color: '#3447B8', icon: 'plus', spots: [] as Spot[] });
const videoData = () => ({ url: '', duration: 0, noSkip: false, items: [] as VideoItem[] });

export function newBlock(kind: Block['kind']): Block {
  const d: Record<Block['kind'], () => any> = {
    text: () => ({ text: '' }), image: () => ({ image: undefined }), video: () => ({ title: '', url: '' }),
    accordion: () => ({ title: '', panels: [newPanel(), newPanel()] }), question: () => newQuestion('mc'),
    quiz: () => ({ ...quizData(), title: 'Kuis', questions: [newQuestion('mc')] }), cards: () => ({ ...cardsData(), title: 'Flashcards', cards: [newCard(), newCard()] }),
    hotspot: () => ({ ...hotData(), title: 'Image Hotspot' }), ivideo: () => ({ ...videoData(), title: 'Video interaktif' }),
  };
  return { id: uid(), kind, data: d[kind]() };
}

export function blank(kind: Kind): Project {
  const now = Date.now();
  const data = kind === 'quiz' ? quizData() : kind === 'cards' ? cardsData() : kind === 'hotspot' ? hotData() : kind === 'video' ? videoData()
    : { cover: { on: true, text: '' }, pages: [newPage('Halaman 1')], color: '#3447B8', summary: true };
  return { id: uid(), kind, title: '', lang: 'id', author: '', license: 'U', created: now, updated: now, data };
}

export function metaOf(p: Project): Meta {
  const n = p.kind === 'book' ? p.data.pages.length : p.kind === 'quiz' ? p.data.questions.length : p.kind === 'cards' ? p.data.cards.length : p.kind === 'video' ? p.data.items.length : p.data.spots.length;
  return { id: p.id, kind: p.kind, title: plain(p.title), updated: p.updated, info: `${n} ${KINDS[p.kind].unit}` };
}
