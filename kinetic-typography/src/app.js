// app.js: pemutar, suara latar, lirik pribadi, sinkronisasi, perekaman.
{
  const $ = id => document.getElementById(id), KEYS = 'kinetik-lirik-v1', ls = { get() { try { return JSON.parse(localStorage.getItem(KEYS)); } catch { return null; } }, set(v) { try { localStorage.setItem(KEYS, JSON.stringify(v)); } catch { } } };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, song = new Audio(); let hasSong = false, playing = false, pos = 0, t0 = 0, started = false, muted = false, syncing = -1, lastF = -1, idle = 0, job = null;
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const now = () => playing ? (hasSong ? song.currentTime : pos + (performance.now() - t0) / 1000) : pos;

  /* suara latar asli: dengung tanpura lembut dan desis hujan, dipakai bila tidak ada lagu */
  let ac, bus, amb, rain, songFile = null, nextNote = 0, noteI = 0;
  function audio() {
    if (ac) { ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); bus = ac.createGain(); bus.connect(ac.destination);
    ({ amb, rain } = bed(ac, bus));
  }
  function bed(ac, out) {
    const amb = ac.createGain(); amb.gain.value = 0; amb.connect(out);
    const n = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = n; s.loop = true; f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = .4; const rain = ac.createGain(); rain.gain.value = 0; s.connect(f).connect(rain).connect(amb); s.start();
    for (const [h, v] of [[73.4, .05], [110, .035], [146.8, .025]]) for (const q of [-3, 3]) { const o = ac.createOscillator(), z = ac.createGain(), l = ac.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = h; o.detune.value = q; z.gain.value = v; l.type = 'lowpass'; l.frequency.value = 500; o.connect(l).connect(z).connect(amb); o.start(); }
    return { amb, rain };
  }
  function pluck(f, t, v, ac, amb) { const o = ac.createOscillator(), z = ac.createGain(), l = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; l.type = 'lowpass'; l.Q.value = 5; l.frequency.setValueAtTime(f * 7, t); l.frequency.exponentialRampToValueAtTime(f * 1.4, t + 2.4); z.gain.setValueAtTime(0.0001, t); z.gain.exponentialRampToValueAtTime(v, t + .02); z.gain.exponentialRampToValueAtTime(.0001, t + 3.6); o.connect(l).connect(z).connect(amb); o.start(t); o.stop(t + 3.7); }
  function score(T, k) {
    if (!ac) return; const on = playing && !hasSong && !muted, c = ac.currentTime, tail = 1 - st(T, G.total - 9, G.total - 1); amb.gain.setTargetAtTime(on ? .75 * tail : 0, c, .25); rain.gain.setTargetAtTime(rainOf(k), c, .8); song.muted = muted;
    if (!on) { nextNote = c + .1; return; } while (nextNote < c + .25) { if (nextNote < c) nextNote = c + .02; nextNote += note(noteI++, nextNote, k, ac, amb); }
  }
  function note(i, t, k, ac, amb) { pluck([110, 146.8, 146.8, 73.4][i % 4], t, .07, ac, amb); if (k !== 0 && i % 6 === 3) pluck([293.7, 330, 440, 370, 587.3][Math.floor(rnd(i) * 5)], t + .4, .025, ac, amb); return i % 4 === 3 ? 1.7 : 1.05; }
  const rainOf = k => k === 0 ? .055 : k === 4 ? .03 : .006, sceneOf = T => SCENES.reduce((a, s, i) => T >= s.at() ? i : a, 0);
  // suara untuk MP4: lagu pilihan, atau suara latar yang dirender luring
  async function soundtrack(from, to) {
    const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, o = new O(2, Math.ceil((to - from) * MP4.rate), MP4.rate);
    if (songFile) { const b = await o.decodeAudioData(await songFile.arrayBuffer()), n = o.createBufferSource(); n.buffer = b; n.connect(o.destination); n.start(0, from); return o.startRendering(); }
    const { amb, rain } = bed(o, o.destination), end = G.total - from; amb.gain.setTargetAtTime(.75, 0, .25); if (end - 9 > 0 && to > G.total - 9) { amb.gain.setValueAtTime(.75, end - 9); amb.gain.linearRampToValueAtTime(0, end - 1); }
    rain.gain.setValueAtTime(rainOf(sceneOf(from)), 0); SCENES.forEach((s, i) => { const t = s.at() - from; if (t > 0 && t < to - from) rain.gain.setTargetAtTime(rainOf(i), t, .8); });
    for (let t = .1, i = 0; t < to - from; i++) t += note(i, t, sceneOf(from + t), o, amb); return o.startRendering();
  }

  /* pemutar */
  function play() { audio(); if (now() >= G.total - .1) seek(0); if (!started) { started = true; $('start').hidden = true; $('bar').hidden = false; pos = 0; } if (hasSong) { song.currentTime = pos; song.play().catch(() => { hasSong = false; }); } t0 = performance.now(); playing = true; ui(); }
  function pause() { pos = now(); playing = false; song.pause(); ui(); }
  function seek(t) { pos = cl(t, 0, G.total); t0 = performance.now(); if (hasSong) song.currentTime = pos; lastF = -1; }
  const toggle = () => playing ? pause() : play();
  function ui() { $('pp').setAttribute('d', playing ? 'M5 3h5v18H5zM14 3h5v18h-5z' : 'M6 3l15 9-15 9z'); wake(); }
  function wake() { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => { if (playing && syncing < 0 && !$('dlg').open && !$('vid').open && !$('bar').contains(document.activeElement?.matches(':focus-visible') ? document.activeElement : null)) document.body.classList.add('idle'); }, 2600); }
  function frame() {
    requestAnimationFrame(frame); if (job) return; const T = now(), c = performance.now() / 1000, fps = playing ? 30 : 8, f = Math.floor(c * fps); if (f === lastF || (!playing && calm && lastF !== -1)) return; lastF = f;
    if (playing && T >= G.total - .03) { pos = G.total; playing = false; song.pause(); if (syncing >= 0) endSync(); ui(); }
    const k = render(started ? T : Math.min(3.6, slotAt(0) - 1.3), c, !calm); if (started) { if (document.activeElement !== $('seek') || playing) $('seek').value = T; $('time').textContent = `${fmt(T)} / ${fmt(G.total)}`; $('seek').setAttribute('aria-valuetext', `${fmt(T)}, ${SCENES[k].n}`); } score(T, k);
  }

  /* lirik pribadi */
  function parse(raw) {
    const L = [], S = []; for (let l of raw.split(/\r?\n/)) { l = l.trim(); if (!l || /^[-–—_=*]+$/.test(l) || /^\[[a-z]+:/i.test(l)) continue; const m = l.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/); if (m) { if (!m[3]) continue; S[L.length] = +m[1] * 60 + +m[2]; l = m[3]; } L.push(l); }
    let title = ''; if (L.length && S[0] === undefined && (L.length === NL + 1 || (L[0] === L[0].toUpperCase() && L[0].length < 60))) { title = L.shift(); S.shift(); }
    return { title, L, S };
  }
  function tell() { const { L, title } = parse($('txt').value), n = L.length; $('info').textContent = !n ? '' : n === NL ? `Pas, 23 baris${title ? ', judul: ' + title : ''}.` : n < NL ? `Baru ${n} dari 23 baris; adegan sisanya tampil tanpa teks.` : `Ada ${n} baris; hanya 23 pertama yang dipakai.`; }
  const okTimes = S => S.length === NL && S.every((x, i) => Number.isFinite(x) && (i ? x > S[i - 1] : x >= 0));
  function use(raw, S) { const p = parse(raw); if (!p.L.length) return false; G.lines = p.L.slice(0, NL); G.title = p.title || DEMO.fallback || ' '; G.own = true; const s = p.S.slice(0, NL); G.S = okTimes(s) ? s : S && okTimes(S) ? S.slice() : G.S; if (G.S[0] < 1.5) G.S[0] = 1.5; G.rev++; return true; }
  const store = () => ls.set({ raw: G.own ? $('txt').value : '', S: G.S });
  function open() { if (playing) pause(); tell(); $('dlg').showModal(); }
  function begin() { $('dlg').close(); started = true; $('start').hidden = true; $('bar').hidden = false; seek(0); play(); }

  /* sinkronisasi dengan ketukan */
  function startSync() { if ($('txt').value.trim()) use($('txt').value); syncing = 0; $('sync').hidden = false; showNext(); begin(); }
  function showNext() { $('next').textContent = syncing < NL ? `Baris ${syncing + 1}: ${G.lines[syncing] || '(kosong)'}` : 'Semua baris sudah ditandai.'; }
  function mark() { if (syncing < 0 || syncing >= NL) return; const t = Math.max(now() - .12, syncing ? G.S[syncing - 1] + .4 : 1.5), d = t - G.S[syncing]; for (let i = syncing; i < NL; i++) G.S[i] += d; syncing++; showNext(); }
  function undo() { if (syncing <= 0) return; syncing--; seek(Math.max(0, G.S[syncing] - 4)); G.S[syncing] = Math.max(G.S[syncing], now() + 4); for (let i = syncing + 1; i < NL; i++) G.S[i] = Math.max(G.S[i], G.S[i - 1] + 1); showNext(); }
  function endSync() { syncing = -1; $('sync').hidden = true; store(); wake(); }

  $('go').onclick = play; $('paste').onclick = $('edit').onclick = open; $('play').onclick = $('film').onclick = () => syncing >= 0 ? mark() : started ? toggle() : play();
  $('play').onclick = toggle; $('seek').oninput = e => seek(+e.target.value); $('mute').onclick = () => { muted = !muted; $('mute').textContent = 'Suara: ' + (muted ? 'mati' : 'nyala'); };
  $('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => { });
  $('txt').oninput = () => { tell(); const o = ls.get() || {}; ls.set({ ...o, draft: $('txt').value }); };
  $('save').onclick = () => { if (!use($('txt').value)) { $('info').textContent = 'Tempel lirik dulu di kotak di atas.'; $('txt').focus(); return; } store(); begin(); };
  $('demo').onclick = () => { Object.assign(G, { title: DEMO.title, lines: DEMO.lines, S: TIMES.slice(), own: false }); G.rev++; $('txt').value = ''; ls.set(null); begin(); };
  $('close').onclick = () => $('dlg').close(); $('dosync').onclick = startSync; $('tap').onclick = mark; $('undo').onclick = undo; $('stop').onclick = endSync;
  $('lrc').onclick = async () => { const s = G.lines.map((l, i) => `[${String(Math.floor(G.S[i] / 60)).padStart(2, '0')}:${(G.S[i] % 60).toFixed(2).padStart(5, '0')}]${l}`).join('\n'); try { await navigator.clipboard.writeText((G.title.trim() ? G.title + '\n' : '') + s); $('info').textContent = 'LRC tersalin.'; } catch { $('txt').value = s; $('txt').select(); $('info').textContent = 'Salin teks di kotak secara manual.'; } };
  $('song').onchange = e => { const f = e.target.files[0]; if (!f) return; if (song.src) URL.revokeObjectURL(song.src); song.src = URL.createObjectURL(f); $('sname').textContent = f.name; song.onloadedmetadata = () => { hasSong = true; songFile = f; if (Number.isFinite(song.duration)) { G.total = Math.max(song.duration, G.S[22] + 24); if (song.duration < G.S[22] + 12) $('info').textContent = 'Lagu lebih pendek dari garis waktu; sinkronkan ketukannya.'; G.total = song.duration; $('seek').max = G.total; } }; song.onerror = () => { hasSong = false; songFile = null; $('info').textContent = 'Berkas ini tidak bisa diputar di peramban. Coba MP3.'; }; };
  $('dlg').addEventListener('close', wake); for (const ev of ['pointermove', 'pointerdown', 'keydown']) addEventListener(ev, wake);
  addEventListener('keydown', e => { if ($('dlg').open || $('vid').open || e.target.matches('textarea')) return; if (e.code === 'Space') { if (e.target.matches('button') && syncing < 0) return; e.preventDefault(); if (e.repeat) return; syncing >= 0 ? mark() : toggle(); } else if (e.key === 'f') $('full').click(); else if (e.key === 'm') $('mute').click(); else if (/^Arrow(Left|Right)$/.test(e.key) && started && e.target !== $('seek')) seek(now() + (e.key === 'ArrowLeft' ? -5 : 5)); });
  addEventListener('keyup', e => { if (e.code === 'Space' && syncing >= 0) e.preventDefault(); });

  /* buat MP4: unduhan biasa saat berkas dibuka langsung, lewat claude.downloads di halaman tautan */
  const framed = window !== window.top; let result = null, saver = null; const say = t => { $('vinfo').textContent = t; };
  const left = s => s > 90 ? `sekitar ${Math.round(s / 60)} menit lagi` : `sekitar ${Math.max(1, Math.round(s))} detik lagi`;
  function openVideo() {
    if (playing) pause(); if (!started) { started = true; $('start').hidden = true; $('bar').hidden = false; } $('vsong').textContent = songFile ? 'Suara: ' + songFile.name : 'Suara: latar bawaan. Untuk memakai lagumu, pilih dulu berkasnya di Lirik dan lagu.'; $('vtext').textContent = G.own ? 'Teks: lirikmu.' : 'Teks: puisi contoh. Tempel lirikmu dulu bila ingin memakainya.';
    if (!MP4.ok()) { say('Peramban ini belum bisa membuat MP4. Buka di Chrome, Edge, atau Safari versi terbaru.'); $('vgo').disabled = true; } $('vid').showModal();
    if (framed && !saver) window.claude?.use?.('downloads').then(d => { saver = d; });
  }
  async function generate() {
    const part = $('vpart').value, back = now(), from = part === 'all' ? 0 : Math.min(back, G.total - 1), to = part === 'all' ? G.total : Math.min(G.total, from + 15), h = +$('vsize').value, w = Math.round(h * 16 / 9);
    const me = { stop: false }; job = me; result = null; $('vsave').hidden = true; $('vgo').hidden = $('vopts').hidden = true; $('vbar').hidden = $('vstop').hidden = false; $('vclose').hidden = true; $('vbar').value = 0; say('Menyiapkan suara...'); let lock; let msg = '';
    try { lock = await navigator.wakeLock?.request('screen'); } catch { }
    try {
      const codecs = await MP4.codecs(w, h); if (!codecs.video) throw Error('peramban ini tidak punya penyandi video'); const sound = codecs.audio ? await soundtrack(from, to) : null; if (me.stop) return;
      cv.width = w; cv.height = h; W = 1920; H = 1080; SC = h / 1080; const t = performance.now();
      const blob = await MP4.make({ canvas: cv, draw: T => render(T, T), sound, from, to, codecs, stopped: () => me.stop, progress: q => { $('vbar').value = q; const e = (performance.now() - t) / 1000; say(`${Math.floor(q * 100)}%` + (e > 2 && q < 1 ? ', ' + left(e / q * (1 - q)) : '')); } });
      if (!blob) { msg = 'Dibatalkan.'; return; }
      result = { blob, name: ((G.title.trim() || 'kinetic-typography').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'film') + '.mp4' };
      msg = `Selesai: ${(blob.size / 1048576).toFixed(1)} MB, ${w} x ${h}.` + (!codecs.audio ? ' Peramban ini tidak bisa menyandi suara, jadi videonya senyap.' : codecs.audio.box === 'opus' ? ' Suaranya memakai Opus; bila senyap di QuickTime atau editor, buat ulang di Chrome atau Edge di Windows/Mac.' : '') + (codecs.video.box !== 'avc' ? ' Gambarnya bukan H.264, jadi sebagian pemutar mungkin menolaknya.' : '');
      $('vsave').hidden = false; $('vsave').focus();
    } catch (e) { msg = songFile && /decod/i.test(e.name + e.message) ? 'Berkas lagu tidak bisa dibaca. Coba MP3 atau WAV.' : 'Gagal membuat video: ' + (e.message || e.name) + '. Coba ukuran 720p.'; }
    finally { lock?.release?.().catch(() => { }); job = null; resize(); seek(back); $('vbar').hidden = $('vstop').hidden = true; $('vgo').hidden = $('vopts').hidden = $('vclose').hidden = false; $('vgo').textContent = result ? 'Buat ulang' : 'Buat MP4'; say(msg || 'Dibatalkan.'); if (result && !framed) save(); }
  }
  async function save() {
    if (!result) return; if (!framed) { const a = document.createElement('a'); a.href = URL.createObjectURL(result.blob); a.download = result.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return; }
    if (!saver) { say('Halaman ini tidak bisa menyimpan berkas di sini. Buka berkas HTML-nya langsung untuk mengunduh video.'); return; }
    try { await saver.save({ filename: result.name, data: result.blob }); say('Video diserahkan ke unduhan.'); } catch (e) { say(e.code === 'declined' ? 'Belum disimpan. Klik Simpan MP4 bila berubah pikiran.' : e.code === 'too_large' ? 'Berkas terlalu besar untuk aplikasi ini. Buat ulang dengan 720p.' : e.code === 'rate_limited' ? 'Tunggu sebentar, lalu klik Simpan MP4 lagi.' : 'Tidak bisa menyimpan di sini. Buka halaman ini di peramban komputer.'); }
  }
  $('rec').onclick = openVideo; $('vgo').onclick = generate; $('vstop').onclick = () => { if (job) job.stop = true; }; $('vsave').onclick = save; $('vclose').onclick = () => $('vid').close(); $('vid').addEventListener('cancel', e => { if (job) e.preventDefault(); });
  addEventListener('beforeunload', e => { if (job) e.preventDefault(); });

  const sv = ls.get(); if (sv) { $('txt').value = sv.draft || sv.raw || ''; if (sv.raw) use(sv.raw, sv.S); else if (sv.S && okTimes(sv.S)) G.S = sv.S; }
  makeGrain(); resize(); addEventListener('resize', () => { if (!job) resize(); lastF = -1; });
  window.__film = { render, resize, G, seek };
  Promise.all([...document.fonts].map(f => f.load())).finally(() => requestAnimationFrame(frame));
}
