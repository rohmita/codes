// Penyimpanan: tiga slot di localStorage, aman walau penyimpanan diblokir.
import { suara } from './audio.js';
import { jev } from './jev.js';
const K = 'cakrawala.v1.', mem = {};
const get = k => { try { return localStorage.getItem(K + k) ?? mem[k] ?? null; } catch { return mem[k] ?? null; } };
const set = (k, v) => { mem[k] = v; try { localStorage.setItem(K + k, v); return true; } catch { return false; } };
export const baru = (tokoh, slot) => ({ v: 1, slot, tokoh, koin: 100, xp: 0, misi: {}, aktif: null, kota: {}, npc: {}, skill: Object.fromEntries(['matematika', 'logika', 'ipa', 'stem'].map(k => [k, { lv: 1, main: 0, bintang: 0 }])), kristal: [], kartu: [], garasi: ['#ff4f8b'], warna: '#ff4f8b', jenis: 'kota', mobil: ['kota'], baju: null, aksesori: null, punya: [], jam: 16.4, pos: null, stat: { km: 0, tanya: 0, nalar: 0, tertib: 0, main: 0 }, privasi: false, dibuat: Date.now(), diubah: Date.now() });
export let S = baru('kirana', 0);
export const slot = i => { try { const d = JSON.parse(get('slot' + i)); if (!d?.tokoh) return null; const b = baru(d.tokoh, i); return { ...b, ...d, stat: { ...b.stat, ...d.stat }, skill: { ...b.skill, ...d.skill }, slot: i }; } catch { return null; } };
export const pakai = s => { S = s; set('akhir', '' + s.slot); };
export const akhir = () => { const i = get('akhir'); return i == null ? null : slot(+i); };
export const simpan = () => { S.diubah = Date.now(); return set('slot' + S.slot, JSON.stringify(S)); };
export const hapus = i => { delete mem['slot' + i]; try { localStorage.removeItem(K + 'slot' + i); } catch {} };
export const atur = { mutu: 'auto', balik: false, peka: 1, teks: 1, ai: true, tuntun: true };
export function muatAtur() { try { const d = JSON.parse(get('atur')) || {}; Object.assign(atur, d.atur); Object.assign(suara, d.suara); } catch {} jev.aktif = atur.ai; }
export const simpanAtur = () => { jev.aktif = atur.ai; set('atur', JSON.stringify({ atur, suara })); };
export const npcS = id => S.npc[id] ||= { akrab: 0, topik: [], nalar: [], ketemu: false };
export const PANGKAT = ['Warga Baru', 'Penjelajah', 'Penyelidik', 'Perancang', 'Ilmuwan Muda', 'Insinyur Kota', 'Penjaga Cakrawala'];
export const tingkat = xp => Math.min(PANGKAT.length - 1, Math.floor(Math.sqrt(xp / 60))); export const xpUntuk = t => 60 * t * t;
