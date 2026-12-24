const KEY = 'nalarcity.v1';

export const fresh = () => ({
  started: false, name: 'Agen', level: 'SMP', avatar: 0,
  money: 50000, xp: 0, hour: 16.3,
  done: {},       // id -> {stars, mistakes, hints, plays}
  cards: [], upgrades: {}, graffiti: [], color: 0xff5d73,
  offences: 0, unlockAll: false,
  settings: { quality: null, sound: true, station: 1 },
});

export let state = fresh();
export function load(hot) {
  let saved = hot?.state;
  if (!saved) { try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* penyimpanan tidak tersedia */ } }
  if (saved && typeof saved === 'object') {
    state = { ...fresh(), ...saved, settings: { ...fresh().settings, ...saved.settings } };
  }
  return state;
}
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* abaikan */ }
}
export function reset() {
  const settings = state.settings;
  state = { ...fresh(), settings };
  save();
  return state;
}

export const RANKS = [[0, 'Pemula'], [200, 'Penjelajah'], [500, 'Analis'], [900, 'Perekayasa'], [1400, 'Master Nalar']];
export const rank = (xp) => RANKS.filter(([min]) => xp >= min).pop()[1];
