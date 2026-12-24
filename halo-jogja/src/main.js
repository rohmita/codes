import { Game } from './game/game.js';

const root = document.getElementById('app');
const fail = (msg) => {
  const el = document.getElementById('loading');
  el.hidden = false;
  el.textContent = msg;
};

async function start(hot) {
  try {
    await Promise.race([document.fonts.load('900 40px "Saira Extra Condensed"'), new Promise((r) => setTimeout(r, 1500))]);
    const game = new Game(root, hot);
    window.__jogja = game;
    document.getElementById('loading').hidden = true;
    window.claude?.hot?.snapshot?.(() => ({ save: game.save }));
  } catch (e) {
    console.error(e);
    fail('Gim tidak bisa dimulai di perangkat ini. Pastikan browser mendukung WebGL 2, lalu muat ulang.');
  }
}

if (window.claude?.hot?.ready) window.claude.hot.ready(start);
else start(window.claude?.hot?.data);
