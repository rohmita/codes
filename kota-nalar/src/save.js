// Penyimpanan di localStorage: 3 slot permainan + pengaturan bersama. Aman bila localStorage diblokir.
const K = 'kota-nalar:', mem = {};
const rd = k => { try { const v = localStorage.getItem(K + k); return v ? JSON.parse(v) : null; } catch { return mem[k] ? JSON.parse(mem[k]) : null; } };
const wr = (k, v) => { const s = JSON.stringify(v); mem[k] = s; try { localStorage.setItem(K + k, s); return true; } catch { return false; } };
export const DEF_SET = { music: .5, sfx: .8, tts: false, quality: 'auto', diff: 1, sens: 1, autorun: false, big: false };
export const settings = Object.assign({}, DEF_SET, rd('set') || {});
export const saveSettings = () => wr('set', settings);
export const fresh = (name, char) => ({ v: 1, name, char, coins: 200, xp: 0, missions: {}, sides: {}, cards: [], skills: {}, topics: {}, cars: ['gesit'], car: 'gesit', color: '#ff5a5f', paints: ['#ff5a5f'], pos: null, hour: 15.6, play: 0, km: 0, busted: 0, evaded: 0, jump: 0, asked: 0, warn: 0, tips: {}, at: Date.now() });
export const slots = () => [0, 1, 2].map(i => rd('slot' + i));
export const load = i => { const s = rd('slot' + i); return s ? Object.assign(fresh(s.name, s.char), s) : null; };
export const store = (i, s) => { s.at = Date.now(); wr('last', i); return wr('slot' + i, s); };
export const last = () => rd('last');
export const wipe = i => { delete mem['slot' + i]; try { localStorage.removeItem(K + 'slot' + i); } catch { } };
export const RANKS = ['Pemula Nalar', 'Pengamat', 'Penjelajah', 'Pemecah Teka-teki', 'Detektif Kota', 'Perancang Ide', 'Ahli Strategi', 'Ilmuwan Muda', 'Penjaga Kota', 'Legenda Nalar'];
export const need = l => 120 * l + 40 * l * (l - 1) / 2;                      // XP kumulatif menuju level l+1
export const levelOf = xp => { let l = 0; while (xp >= need(l + 1)) l++; return { l: l + 1, cur: xp - need(l), max: need(l + 1) - need(l), rank: RANKS[Math.min(l, RANKS.length - 1)] }; };
