export type Kind = 'book' | 'video' | 'quiz' | 'cards' | 'hotspot';
export type Target = 'new' | 'old';

export interface Img { src: string; alt?: string; w?: number; h?: number }

export interface Option { id: string; text: string; ok: boolean; fb?: string }
export interface Question {
  id: string;
  kind: 'mc' | 'tf' | 'short' | 'cloze';
  text: string;
  image?: Img;
  options: Option[];
  answer: boolean;
  answers: string[];
  cloze: string;
  fbOk?: string;
  fbNo?: string;
  caseSensitive?: boolean;
  typo?: boolean;
}

export interface QuizData {
  intro: string;
  questions: Question[];
  pass: number;
  random: boolean;
  shuffle: boolean;
  solution: boolean;
  retry: boolean;
  fbPass: string;
  fbFail: string;
}

export interface Card { id: string; front: string; back: string; image?: Img; tip?: string }
export interface CardsData { desc: string; cards: Card[]; mode: 'normal' | 'repetition'; random: boolean }

export interface Spot { id: string; x: number; y: number; title: string; text: string; image?: Img; video?: string }
export interface HotspotData { image?: Img; color: string; icon: string; spots: Spot[] }

export interface VideoItem {
  id: string;
  kind: 'text' | 'image' | 'question' | 'jump';
  t: number;
  dur: number;
  x: number;
  y: number;
  label: string;
  text: string;
  image?: Img;
  q?: Question;
  pause: boolean;
  require: boolean;
  poster: boolean;
  to: number;
}
export interface VideoData { url: string; duration: number; noSkip: boolean; items: VideoItem[] }

export interface Panel { id: string; title: string; text: string }
export interface Block {
  id: string;
  kind: 'text' | 'image' | 'video' | 'accordion' | 'question' | 'quiz' | 'cards' | 'hotspot' | 'ivideo';
  data: any;
}
export interface Page { id: string; title: string; blocks: Block[] }
export interface BookData {
  cover: { on: boolean; text: string; image?: Img };
  pages: Page[];
  color: string;
  summary: boolean;
}

export interface Project {
  id: string;
  kind: Kind;
  title: string;
  lang: 'id' | 'en';
  author: string;
  license: string;
  created: number;
  updated: number;
  data: any;
}
export interface Meta { id: string; kind: Kind; title: string; updated: number; info: string; thumb?: string }
