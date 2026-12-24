// HUD, dialog, notifikasi, kuis, dan panel.
import { el, rupiah, rng } from '../util.js';
import { QUIZ, FACTS } from '../data.js';

export class Hud {
  constructor(game, root) {
    this.game = game;
    this.root = root;
    root.insertAdjacentHTML('beforeend', `
      <div id="hud" hidden>
        <div class="obj"><small></small><p></p><div class="bar"><i></i><span></span></div></div>
        <div class="stats">
          <div class="money"></div>
          <div class="stars"></div>
          <div class="hp"><i></i></div>
          <div class="meta"><span class="clock"></span> · <span class="where"></span></div>
          <div class="timer" hidden></div>
        </div>
        <div class="mapwrap"><canvas id="minimap" width="360" height="360"></canvas><button class="bigmap" title="Peta (M)">PETA · M</button></div>
        <div class="speed" hidden><b></b><small>km/j</small></div>
        <div class="menus"><button data-a="journal">Buku Jejak</button><button data-a="photo">Kamera</button><button data-a="radio">Radio</button><button data-a="pause">Jeda</button></div>
        <button class="prompt" hidden></button>
        <div class="toasts"></div>
      </div>
      <div class="dialog" hidden><div class="who"></div><p></p><div class="row"><button class="skip">Lewati</button><button class="next">Lanjut ▶</button></div></div>
      <div class="modal" hidden><div class="panel"></div></div>`);
    const q = (s) => root.querySelector(s);
    this.el = {
      hud: q('#hud'), obj: q('.obj'), objT: q('.obj small'), objP: q('.obj p'), bar: q('.obj .bar'), barI: q('.obj .bar i'), barS: q('.obj .bar span'),
      money: q('.money'), stars: q('.stars'), hp: q('.hp i'), clock: q('.clock'), where: q('.where'), timer: q('.timer'),
      speed: q('.speed'), speedB: q('.speed b'), prompt: q('.prompt'), toasts: q('.toasts'),
      dialog: q('.dialog'), who: q('.dialog .who'), say: q('.dialog p'), next: q('.dialog .next'), skip: q('.dialog .skip'),
      modal: q('.modal'), panel: q('.panel'), minimap: q('#minimap'),
    };
    q('.bigmap').onclick = () => game.input.hit.add('map');
    this.el.minimap.onclick = () => game.input.hit.add('map');
    q('.menus').onclick = (e) => { const a = e.target.dataset.a; if (a) game.input.hit.add(a); e.target.blur(); };
    this.el.prompt.onclick = () => game.input.hit.add(this.promptAct || 'use');
    this.el.next.onclick = () => this.advance();
    this.el.skip.onclick = () => this.advance(true);
    this.cache = {};
  }

  set(key, node, value, prop = 'textContent') {
    if (this.cache[key] === value) return;
    this.cache[key] = value;
    node[prop] = value;
  }
  show(on) { this.el.hud.hidden = !on; }

  stats({ money, stars, evading, hp, clock, where, speed }) {
    this.set('money', this.el.money, rupiah(money));
    this.set('stars', this.el.stars, stars ? '★'.repeat(stars) + '☆'.repeat(5 - stars) : '');
    this.el.stars.classList.toggle('blink', evading);
    this.set('hp', this.el.hp.style, `${Math.max(0, hp)}%`, 'width');
    this.set('clock', this.el.clock, clock);
    this.set('where', this.el.where, where);
    this.el.speed.hidden = speed === null;
    if (speed !== null) this.set('speed', this.el.speedB, String(Math.round(speed * 3.6)));
  }
  objective(title, text) {
    this.el.obj.hidden = !text;
    this.set('objT', this.el.objT, title || '');
    this.set('objP', this.el.objP, text || '');
  }
  progress(value, label) {
    const on = value !== null && value !== undefined;
    this.el.bar.hidden = !on;
    if (!on) return;
    this.el.barI.style.width = `${Math.max(0, Math.min(1, value)) * 100}%`;
    this.el.barS.textContent = label;
  }
  timer(sec) {
    this.el.timer.hidden = sec === null;
    if (sec === null) return;
    const s = Math.max(0, Math.ceil(sec));
    this.set('timer', this.el.timer, `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
    this.el.timer.classList.toggle('low', s <= 15);
  }
  prompt(text, key = 'E', act = 'use') {
    this.el.prompt.hidden = !text;
    if (!text) return;
    this.promptAct = act;
    const v = `<kbd>${key}</kbd> ${text}`;
    if (this.cache.prompt !== v) { this.cache.prompt = v; this.el.prompt.innerHTML = v; }
  }
  toast(text, kind = '') {
    const t = el('div', 'toast ' + kind);
    t.textContent = text;
    this.el.toasts.append(t);
    while (this.el.toasts.children.length > 4) this.el.toasts.firstChild.remove();
    setTimeout(() => t.remove(), 3600 + text.length * 35);
  }

  // ---- dialog ----
  dialog(who, lines) {
    return new Promise((resolve) => {
      this.talk = { who, lines: [].concat(lines), i: 0, resolve };
      this.el.dialog.hidden = false;
      this.line();
    });
  }
  line() {
    const t = this.talk;
    this.el.who.textContent = t.who;
    this.full = t.lines[t.i];
    this.shown = 0;
    this.el.say.textContent = '';
    this.el.skip.hidden = t.lines.length < 2 || t.i === t.lines.length - 1;
    this.opened = performance.now();
  }
  typing(dt) {
    if (!this.talk || this.shown >= this.full.length) return;
    this.shown = Math.min(this.full.length, this.shown + dt * 70);
    this.el.say.textContent = this.full.slice(0, Math.floor(this.shown));
  }
  advance(all) {
    const t = this.talk;
    if (!t || performance.now() - this.opened < 150) return;
    if (!all && this.shown < this.full.length) {
      this.shown = this.full.length;
      this.el.say.textContent = this.full;
      return;
    }
    this.game.audio.sfx('click');
    if (all || ++t.i >= t.lines.length) {
      this.talk = null;
      this.el.dialog.hidden = true;
      t.resolve();
    } else this.line();
  }

  // ---- panel ----
  open(html, { cls = '', onClose } = {}) {
    // buang penangan klik milik panel sebelumnya
    this.el.panel.onclick = null;
    this.el.panel.className = 'panel ' + cls;
    this.el.panel.innerHTML = html;
    this.el.modal.hidden = false;
    this.onClose = onClose;
    this.el.panel.scrollTop = 0;
    return this.el.panel;
  }
  close() {
    if (this.el.modal.hidden) return;
    this.el.modal.hidden = true;
    this.el.panel.innerHTML = '';
    const f = this.onClose;
    this.onClose = null;
    f?.();
  }
  get modalOpen() { return !this.el.modal.hidden; }

  choose(title, body, options) {
    return new Promise((resolve) => {
      const p = this.open(`<h2>${title}</h2><p>${body}</p><div class="opts">${options.map((o, i) => `<button class="btn ${i ? 'ghost' : ''}" data-i="${i}">${o}</button>`).join('')}</div>`);
      this.locked = true;
      p.querySelector('.opts').onclick = (e) => {
        const i = e.target.closest('button')?.dataset.i;
        if (i === undefined) return;
        this.locked = false;
        this.close();
        resolve(+i);
      };
    });
  }

  quiz(key, bonus = 0, { title = 'Kuis Jejak' } = {}) {
    const [question, opts, right, why] = QUIZ[key];
    // acak urutan pilihan
    const r = rng(Math.floor(performance.now()) + 7);
    const order = opts.map((_, i) => i).map((i) => [r(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    return new Promise((resolve) => {
      const p = this.open(`<small>${title}${bonus ? ` · bonus ${rupiah(bonus)}` : ''}</small><h2>${question}</h2>
        <div class="choices">${order.map((i) => `<button data-i="${i}">${opts[i]}</button>`).join('')}</div>
        <p class="why" hidden></p><button class="btn done" hidden>Lanjut</button>`, { cls: 'quiz' });
      this.locked = true;
      let answered = null;
      p.querySelector('.choices').onclick = (e) => {
        const b = e.target.closest('button');
        if (!b || answered !== null) return;
        answered = +b.dataset.i === right;
        for (const c of p.querySelectorAll('.choices button')) {
          if (+c.dataset.i === right) c.classList.add('right');
          else if (c === b) c.classList.add('wrong');
          c.disabled = true;
        }
        const w = p.querySelector('.why');
        w.textContent = (answered ? 'Benar! ' : 'Belum tepat. ') + why;
        w.hidden = false;
        p.querySelector('.done').hidden = false;
        this.game.audio.sfx(answered ? 'coin' : 'fail');
        if (answered && bonus) this.game.earn(bonus, true);
        if (answered) this.game.save.stats.quiz++;
      };
      p.querySelector('.done').onclick = () => {
        this.locked = false;
        this.close();
        resolve(answered);
      };
    });
  }

  fact(key) {
    const [t, body] = FACTS[key];
    this.open(`<small>Catatan sejarah & budaya</small><h2>${t}</h2><p>${body}</p><button class="btn" data-close>Tutup</button>`, { cls: 'fact' })
      .querySelector('[data-close]').onclick = () => this.close();
  }

  banner(title, sub, kind = '') {
    const b = el('div', 'banner ' + kind, `<b></b><span></span>`);
    b.querySelector('b').textContent = title;
    b.querySelector('span').textContent = sub;
    this.root.append(b);
    setTimeout(() => b.remove(), 3800);
  }
}
