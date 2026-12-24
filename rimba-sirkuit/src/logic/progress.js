// Progres pemain, pembukaan misi, dan teks rapor. Bebas tampilan.
import { MISSIONS, SIDE_QUESTS, ALL_QUESTS } from './missions.js';

export const SAVE_KEY = 'rimba-sirkuit-v1';

export function newProgress() {
  return {
    version: 1,
    name: '',
    kelas: '',
    level: 'SMP',
    teacher: false, // buka semua misi
    teacherUsed: false,
    active: 'm1',
    intro: false,
    done: {}, // id -> {stars, gates, tiles}
    stats: {}, // id -> {tests, hint}
    boards: {}, // id -> [[key, comp]]
    free: [], // sirkuit mode bebas
    edits: {}, // indeks voxel -> id balok
    player: null,
    time: 0.3,
    settings: { music: true, sound: true, lite: false },
  };
}

export function loadProgress(storage) {
  const base = newProgress();
  try {
    const raw = storage?.getItem(SAVE_KEY);
    if (!raw) return base;
    const p = JSON.parse(raw);
    if (!p || p.version !== 1) return base;
    return { ...base, ...p, settings: { ...base.settings, ...p.settings } };
  } catch {
    return base;
  }
}

export function saveProgress(storage, progress) {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function isUnlocked(progress, id) {
  const side = SIDE_QUESTS.find((q) => q.id === id);
  if (side) {
    if (side.sma && progress.level !== 'SMA') return progress.teacher;
    return progress.teacher || Boolean(progress.done.m2);
  }
  const i = MISSIONS.findIndex((m) => m.id === id);
  if (i < 0) return false;
  return progress.teacher || i === 0 || Boolean(progress.done[MISSIONS[i - 1].id]);
}

export const sandboxUnlocked = (progress) => progress.teacher || Boolean(progress.done.m3);
export const nextMission = (progress) => MISSIONS.find((m) => !progress.done[m.id]) || null;

export function recordStats(progress, id) {
  return (progress.stats[id] ||= { tests: 0, hint: 0 });
}

export function completeQuest(progress, id, stars, used) {
  const prev = progress.done[id];
  if (!prev || stars > prev.stars) progress.done[id] = { stars, ...used };
  return progress.done[id];
}

export const totalStars = (progress) => ALL_QUESTS.reduce((n, q) => n + (progress.done[q.id]?.stars || 0), 0);

const CONCEPTS = {
  m1: 'sinyal 0/1, masukan dan keluaran', m2: 'gerbang AND dan tabel kebenaran', m3: 'gerbang OR', m4: 'gerbang NOT dan sensor',
  m5: 'gerbang XOR', m6: 'menggabung gerbang menjadi aturan', m7: 'algoritma: urutan, percabangan, waktu, debugging', m8: 'bilangan biner dan penjumlah',
  radio: 'nilai tempat biner', pohon: 'gabungan NOT dan AND', bengkel: 'debugging sirkuit', ingatan: 'memori (flip-flop)', suar: 'clock', nand: 'NAND sebagai gerbang universal',
};

export function buildReport(progress, date = new Date()) {
  const stars = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
  const line = (q, label) => {
    const d = progress.done[q.id];
    const s = progress.stats[q.id] || { tests: 0, hint: 0 };
    const state = d ? `${stars(d.stars)} selesai` : s.tests ? 'sedang dikerjakan' : 'belum';
    const extra = d || s.tests ? ` (uji ${s.tests} kali, petunjuk tingkat ${s.hint}${d ? `, ${d.gates} gerbang, ${d.tiles} blok` : ''})` : '';
    return `${label} ${q.title}: ${state}${extra}`;
  };
  const sides = SIDE_QUESTS.filter((q) => !q.sma || progress.level === 'SMA' || progress.done[q.id]);
  const learned = ALL_QUESTS.filter((q) => progress.done[q.id]).map((q) => CONCEPTS[q.id]);
  return [
    'RAPOR RIMBA SIRKUIT',
    `Nama: ${progress.name || '(belum diisi)'}`,
    `Kelas: ${progress.kelas || '(belum diisi)'}`,
    `Jenjang: ${progress.level}`,
    `Tanggal: ${date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`,
    '',
    'Misi utama',
    ...MISSIONS.map((q) => line(q, `${q.num}.`)),
    '',
    'Side quest',
    ...sides.map((q) => line(q, '-')),
    '',
    `Total bintang: ${totalStars(progress)}`,
    `Konsep yang sudah dipraktikkan: ${learned.length ? learned.join('; ') : 'belum ada'}`,
    progress.teacherUsed ? 'Catatan: mode guru (buka semua misi) pernah diaktifkan.' : null,
    '',
    'Gim Rimba Sirkuit, dibuat oleh @mtamim.',
  ].filter((l) => l !== null).join('\n');
}
