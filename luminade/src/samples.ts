import type { Kind, Project } from './types';
import { blank, newBlock, newCard, newItem, newPage, newQuestion } from './model';
import { uid } from './util';

/** Every format opens on something that already works, to be typed over. */
const mc = (text: string, opts: string[], right = 0, ok = '', no = '') => ({ ...newQuestion('mc'), text, options: opts.map((t, i) => ({ id: uid(), text: t, ok: i === right })), fbOk: ok, fbNo: no });
const tf = (text: string, answer: boolean, ok = '', no = '') => ({ ...newQuestion('tf'), text, answer, fbOk: ok, fbNo: no });
const short = (text: string, answers: string[]) => ({ ...newQuestion('short'), text, answers });
const cloze = (text: string, c: string) => ({ ...newQuestion('cloze'), text, cloze: c });

const LEAF = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="720" viewBox="0 0 1200 720"><rect width="1200" height="720" fill="#eaf2fb"/><rect y="560" width="1200" height="160" fill="#c9a27a"/><rect y="560" width="1200" height="14" fill="#a98058"/><circle cx="1040" cy="130" r="72" fill="#f2a93b"/><g stroke="#f2a93b" stroke-width="10" stroke-linecap="round"><path d="M1040 26V4M944 130h-24M972 62l-18-18M972 198l-18 18M1108 198l18 18"/></g><path d="M600 566V250" stroke="#4f8a3c" stroke-width="20" stroke-linecap="round"/><path d="M600 430C480 440 390 380 350 280c120-20 220 30 250 150z" fill="#5fa548"/><path d="M600 340c110 10 200-40 240-140-120-20-210 30-240 140z" fill="#6fb857"/><path d="M600 430C520 390 440 340 350 280M600 340c60-60 140-100 240-140" stroke="#3f7430" stroke-width="5" fill="none"/><g fill="#e4572e"><circle cx="600" cy="150" r="42"/><circle cx="652" cy="190" r="42"/><circle cx="632" cy="250" r="42"/><circle cx="568" cy="250" r="42"/><circle cx="548" cy="190" r="42"/></g><circle cx="600" cy="206" r="34" fill="#f2c94c"/><g stroke="#8a5a34" stroke-width="11" fill="none" stroke-linecap="round"><path d="M600 570c-10 50-70 60-110 100M600 570c0 60 0 80 6 120M600 570c14 50 70 60 116 94"/></g></svg>`;
async function plant() {
  const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(LEAF); await im.decode();
  const c = document.createElement('canvas'); c.width = 1200; c.height = 720; c.getContext('2d')!.drawImage(im, 0, 0);
  return { src: c.toDataURL('image/jpeg', 0.85), w: 1200, h: 720, alt: 'Ilustrasi tumbuhan berbunga dengan akar, batang, daun, dan bunga' };
}
const spots = () => [
  { id: uid(), x: 50, y: 29, title: 'Bunga', text: '<p>Bunga adalah alat <strong>perkembangbiakan</strong>. Setelah penyerbukan, bunga berubah menjadi buah dan biji.</p>' },
  { id: uid(), x: 37, y: 47, title: 'Daun', text: '<p>Daun menjadi tempat utama <strong>fotosintesis</strong>, yaitu pembuatan makanan dengan bantuan cahaya matahari.</p>' },
  { id: uid(), x: 50, y: 68, title: 'Batang', text: '<p>Batang menopang tumbuhan dan mengangkut air dari akar ke daun.</p>' },
  { id: uid(), x: 45, y: 90, title: 'Akar', text: '<p>Akar menyerap air dan mineral dari tanah.</p>' },
];
const questions = () => [
  mc('Bagian tumbuhan yang menjadi tempat utama fotosintesis adalah ...', ['Daun', 'Akar', 'Batang', 'Bunga'], 0, 'Tepat. Klorofil paling banyak terdapat di daun.', 'Ingat, fotosintesis memerlukan klorofil. Bagian mana yang paling hijau?'),
  tf('Akar menyerap air dan mineral dari tanah.', true, 'Benar. Air lalu diangkut ke daun lewat batang.', 'Coba ingat lagi fungsi akar.'),
  short('Zat hijau daun disebut ...', ['klorofil', 'chlorophyll']),
  cloze('Lengkapi kalimat berikut.', 'Fotosintesis mengubah karbon dioksida dan *air* menjadi glukosa dan *oksigen/O2*.'),
];

export async function sample(kind: Kind): Promise<Project> {
  const p = blank(kind);
  if (kind === 'quiz') { p.title = 'Kuis bagian tumbuhan'; p.data.questions = questions(); p.data.fbPass = 'Bagus, kamu sudah memahami materi ini.'; p.data.fbFail = 'Baca lagi materinya, lalu coba sekali lagi.'; }
  if (kind === 'cards') {
    p.title = 'Kosakata sains'; p.data.desc = 'Baca istilahnya, tebak artinya, lalu balik kartunya.';
    p.data.cards = [newCard('Fotosintesis', 'Proses tumbuhan membuat makanan dengan bantuan cahaya'), newCard('Klorofil', 'Zat hijau daun yang menangkap cahaya'), newCard('Stomata', 'Mulut daun, tempat keluar masuknya gas'), newCard('Xilem', 'Pembuluh yang mengangkut air dari akar ke daun')];
  }
  if (kind === 'hotspot') { p.title = 'Bagian-bagian tumbuhan'; p.data.image = await plant(); p.data.spots = spots(); }
  if (kind === 'video') {
    p.title = 'Video interaktif baru';
    p.data.items = [
      { ...newItem('text', 5), label: 'Sebelum mulai', text: '<p>Perhatikan bagian ini baik-baik. Akan ada pertanyaan setelahnya.</p>' },
      { ...newItem('question', 15), label: 'Pertanyaan 1', q: tf('Tulis pernyataan tentang isi video di sini.', true) },
    ];
  }
  if (kind === 'book') {
    p.title = 'Mengenal tumbuhan'; p.data.cover.text = 'Materi singkat tentang bagian tumbuhan dan fungsinya.';
    const im = await plant();
    const a = newPage('Bagian tumbuhan'), b = newPage('Fotosintesis'), c = newPage('Latihan');
    const t = (html: string) => ({ ...newBlock('text'), data: { text: html } });
    a.blocks = [t('<h2>Bagian tumbuhan</h2><p>Tumbuhan tersusun atas akar, batang, daun, dan bunga. Setiap bagian punya tugas sendiri.</p><p>Klik setiap titik pada gambar untuk mempelajarinya.</p>'), { ...newBlock('hotspot'), data: { ...newBlock('hotspot').data, title: 'Bagian-bagian tumbuhan', image: im, spots: spots() } }];
    b.blocks = [t('<h2>Fotosintesis</h2><p>Fotosintesis adalah cara tumbuhan membuat makanannya sendiri. Bahan yang dibutuhkan adalah:</p><ul><li>karbon dioksida dari udara</li><li>air dari tanah</li><li>cahaya matahari</li></ul>'),
      { ...newBlock('accordion'), data: { title: 'Istilah penting', panels: [{ id: uid(), title: 'Apa itu klorofil?', text: '<p>Zat hijau daun yang menangkap energi cahaya.</p>' }, { id: uid(), title: 'Apa itu stomata?', text: '<p>Lubang kecil di permukaan daun, tempat keluar masuknya gas.</p>' }] } },
      { ...newBlock('question'), data: tf('Fotosintesis membutuhkan cahaya.', true) }];
    const q = newBlock('quiz'); q.data.title = 'Kuis akhir'; q.data.questions = questions(); c.blocks = [t('<p>Kerjakan soal berikut untuk mengecek pemahamanmu.</p>'), q];
    p.data.pages = [a, b, c]; p.data.cover.image = im;
  }
  return p;
}
