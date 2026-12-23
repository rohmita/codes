import type { Meta, Project } from './types';
import { metaOf } from './model';

const INDEX = 'luminade:index', KEY = (id: string) => 'luminade:p:' + id;
export const LIMIT = 5_200_000;
export class FullError extends Error {}

export const list = (): Meta[] => { try { return (JSON.parse(localStorage.getItem(INDEX) || '[]') as Meta[]).sort((a, b) => b.updated - a.updated); } catch { return []; } };
export const load = (id: string): Project | null => { try { return JSON.parse(localStorage.getItem(KEY(id)) || 'null'); } catch { return null; } };
export function save(p: Project) {
  try {
    localStorage.setItem(KEY(p.id), JSON.stringify(p));
    localStorage.setItem(INDEX, JSON.stringify([metaOf(p), ...list().filter(m => m.id !== p.id)]));
  } catch (e: any) {
    if (e?.name === 'QuotaExceededError' || e?.code === 22) throw new FullError('Ruang penyimpanan peramban penuh. Ekspor lalu hapus proyek lama, atau kurangi gambar.');
    throw new Error('Peramban ini tidak mengizinkan penyimpanan. Matikan mode privat atau izinkan data situs.');
  }
}
export const remove = (id: string) => { localStorage.setItem(INDEX, JSON.stringify(list().filter(m => m.id !== id))); localStorage.removeItem(KEY(id)); };
export const usage = () => { let n = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; n += k.length + (localStorage.getItem(k) || '').length; } } catch { /* blocked */ } return n; };
export const pref = (k: string, v?: string) => { try { if (v !== undefined) localStorage.setItem('luminade:' + k, v); return localStorage.getItem('luminade:' + k); } catch { return null; } };
