// Kegiatan sampingan: ngojek, Kartu Budaya, foto, masangin, bersih-bersih, jajan.
import * as THREE from 'three';
import { randomHuman, instanced } from '../models.js';
import { bundle, Box, Cyl, Cone, mat } from '../gfx/builder.js';
import { Ped } from '../sim/actors.js';
import { PHOTO_SPOTS, RIDER_QUIZ, PLACES } from '../data.js';
import { dist, rng, rupiah, el, clamp } from '../util.js';

const DESTS = [
  ['Tugu', -4, -171], ['Stasiun Kota', -5, -55], ['Pasar Gedhe', 5, 6], ['Benteng Vredeburg', 4, 50], ['gerbang Kraton', 0, 141],
  ['Taman Sari', -111, 154], ['Kampung Batik', -206, -14], ['Kotagede', 164, 200], ['Alun-alun Kidul', 0, 226], ['Panggung Krapyak', 8, 302], ['Kantor Polisi', 100, -96],
];
export const OJEK_BASE = { x: -10, z: -92 };

export function setupCity(game, R) {
  // pangkalan ojek
  R.batch.cyl(mat('flatV', () => new THREE.MeshStandardMaterial({ vertexColors: true })), -11.4, 1.3, -92, 0.08, 0.08, 2.6, '#444');
  R.batch.build(R.group);
  R.sign('PANGKALAN OJEK', -11.4, 2.8, -92, Math.PI / 2, 2.8, 0.7, { bg: '#1f7a5c', fg: '#fff5dc' });
  R.action({ x: OJEK_BASE.x, z: OJEK_BASE.z, r: 4, label: 'Mulai ngojek', when: () => !game.run && !game.ojek && ['motor'].includes(game.player.vehicle?.type), use: () => startOjek(game) });
  R.action({ x: OJEK_BASE.x, z: OJEK_BASE.z, r: 4, label: 'Ngojek butuh skutik', when: () => !game.run && !game.ojek && game.player.vehicle?.type !== 'motor', use: () => game.hud.toast('Naik motor dulu, lalu kembali ke pangkalan.') });
  R.poi('ojek', 'Pangkalan Ojek', OJEK_BASE.x, OJEK_BASE.z, '#35c28f', 'O');

  // sampah di Malioboro
  const r = rng(99);
  const geo = bundle([
    [Box(0.22, 0.12, 0.3), '#d8d8d8', 0, 0.12, 0, 0.6],
    [Cyl(0.07, 0.07, 0.24, 8), '#d9432b', 0.2, 0.1, 0.1, 0, 1.4],
    [Box(0.3, 0.02, 0.3), '#9ac46a', -0.15, 0.06, -0.1, 1.1],
  ]).geometry;
  R.litter = [];
  for (let i = 0; i < 10; i++) {
    const x = r.pick([-7.4, 7.4]) + r.range(-0.7, 0.7), z = -162 + i * 21 + r.range(-5, 5);
    const mesh = new THREE.Mesh(geo, mat('litter', () => new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#333322' })));
    mesh.position.set(x, 0.06, z);
    mesh.visible = false;
    R.group.add(mesh);
    R.litter.push({ x, z, mesh, got: false });
  }
  R.action({
    x: 10, z: -104, r: 3, label: 'Ikut aksi bersih Malioboro', when: () => !game.run && !game.litter && !game.save.stats.litter && !game.player.vehicle,
    use: () => {
      game.litter = true;
      R.litter.forEach((l) => { l.mesh.visible = !l.got; });
      game.hud.toast('Pungut 10 sampah di sepanjang Malioboro. Cukup dilewati.', 'good');
    },
  });
  R.sign('BERSIH MALIOBORO', 11.6, 2.4, -104, -Math.PI / 2, 2.8, 0.7, { bg: '#f5e6c4', fg: '#1f5a3a' });
}

// ---------------- Ojek ----------------
export function startOjek(game) {
  game.ojek = { phase: 'new', count: 0 };
  game.hud.toast('Mode ngojek aktif. Turun dari motor untuk berhenti.', 'good');
}
export function stopOjek(game, msg) {
  const o = game.ojek;
  if (!o) return;
  if (o.ped) game.removeActor('city', o.ped);
  if (o.rider && o.veh) o.veh.mesh.remove(o.rider);
  game.ojek = null;
  game.blips = [];
  game.setMarker(null);
  game.hud.objective(null);
  game.hud.timer(null);
  if (msg) game.hud.toast(msg);
}

export function updateOjek(game, dt) {
  const o = game.ojek;
  if (!o) return;
  if (game.regionId !== 'city' || game.player.vehicle?.type !== 'motor') return stopOjek(game, 'Selesai ngojek.');
  if (game.busy) return;
  const R = game.region, p = game.playerPos(), v = game.player.vehicle;
  if (o.phase === 'new') {
    const options = DESTS.filter(([, x, z]) => { const d = dist(x, z, p.x, p.z); return d > 30 && d < 180; });
    const pick = options[Math.floor(Math.random() * options.length)] || DESTS[0];
    o.from = pick;
    o.veh = v;
    o.ped = new Ped(R, randomHuman(rng(Date.now() % 100000)), pick[1], pick[2]);
    game.addActor('city', o.ped);
    o.phase = 'pickup';
    game.hud.objective('Ojek', `Jemput penumpang di ${pick[0]}`);
    game.setMarker({ region: 'city', x: pick[1], z: pick[2] });
  } else if (o.phase === 'pickup') {
    o.ped.mesh.userData.animate(dt, 0);
    if (dist(p.x, p.z, o.ped.x, o.ped.z) < 6 && Math.abs(v.speed) < 3) {
      game.removeActor('city', o.ped);
      o.rider = o.ped.mesh;
      o.ped = null;
      o.rider.rotation.set(0, 0, 0);
      o.rider.position.set(0, 0.28, -0.55);
      o.rider.userData.animate(0, 0, 'ride');
      v.mesh.add(o.rider);
      const far = DESTS.filter(([n, x, z]) => n !== o.from[0] && dist(x, z, p.x, p.z) > 90);
      o.to = far[Math.floor(Math.random() * far.length)];
      o.length = dist(p.x, p.z, o.to[1], o.to[2]);
      o.time = o.length / 6.5 + 22;
      o.ask = 4 + Math.random() * 3;
      o.tip = 0;
      o.phase = 'ride';
      game.audio.sfx('door');
      game.hud.toast(`"Ke ${o.to[0]}, ya, Mas!"`);
      game.setMarker({ region: 'city', x: o.to[1], z: o.to[2] });
    }
  } else if (o.phase === 'ride') {
    o.time -= dt;
    game.hud.timer(o.time);
    game.hud.objective('Ojek', `Antar ke ${o.to[0]}`);
    if (o.ask > 0 && (o.ask -= dt) <= 0) {
      const key = RIDER_QUIZ[(game.save.stats.ojek + o.count) % RIDER_QUIZ.length];
      game.hud.quiz(key, 10000, { title: 'Penumpang penasaran bertanya…' });
      return;
    }
    if (o.time <= 0) return stopOjek(game, 'Penumpang keburu turun. Lain kali lebih cepat.');
    if (dist(p.x, p.z, o.to[1], o.to[2]) < 7 && Math.abs(v.speed) < 4) {
      const pay = Math.round((10000 + o.length * 40) / 500) * 500;
      v.mesh.remove(o.rider);
      o.rider = null;
      game.earn(pay);
      game.save.stats.ojek++;
      o.count++;
      o.phase = 'new';
      game.hud.timer(null);
      game.hud.toast(`Sampai! Ongkos ${rupiah(pay)}. Penumpang berikutnya…`, 'good');
      game.persist();
    }
  }
}

// ---------------- Kartu Budaya ----------------
let cardGeo = null;
export function cardMeshes(game, R) {
  cardGeo ||= bundle([
    [Box(0.34, 0.5, 0.05), '#ffd75e', 0, 0.05, 0],
    [Cone(0.2, 0.28, 6), '#ffd75e', 0, 0.44, 0],
    [Box(0.55, 0.06, 0.05), '#c9772a', 0, 0.1, 0.04, 0, 0, 0.5],
    [Cyl(0.02, 0.02, 0.5), '#8a4a1a', 0, -0.35, 0],
  ]).geometry;
  const m = mat('card', () => new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#8a5a08', metalness: 0.5, roughness: 0.3 }));
  R.cardMeshes = R.cards.map((c) => {
    const mesh = new THREE.Mesh(cardGeo, m);
    mesh.position.set(c.x, c.y + 1.2, c.z);
    mesh.visible = !game.save.cards.includes(c.id);
    R.group.add(mesh);
    return mesh;
  });
  R.animators.push((dt, t) => R.cardMeshes.forEach((mesh, i) => {
    mesh.rotation.y = t * 2 + i;
    mesh.position.y = R.cards[i].y + 1.2 + Math.sin(t * 2.5 + i) * 0.15;
  }));
}

export function updatePickups(game) {
  const R = game.region, p = game.playerPos();
  R.cards.forEach((c, i) => {
    if (game.save.cards.includes(c.id) || dist(p.x, p.z, c.x, c.z) > 2 || Math.abs(p.y - c.y) > 2.5) return;
    game.save.cards.push(c.id);
    R.cardMeshes[i].visible = false;
    game.audio.sfx('card');
    game.earn(5000, true);
    game.hud.toast(`Kartu Budaya ${game.save.cards.length}/${game.totalCards} · +Rp5.000`, 'good');
    game.unlockFact(c.factKey);
    if (game.save.cards.length === game.totalCards) {
      game.earn(500000);
      game.hud.banner('KOLEKSI LENGKAP', `Bonus ${rupiah(500000)}`);
    }
    game.persist();
  });
  if (game.litter && game.regionId === 'city') {
    for (const l of R.litter) {
      if (l.got || dist(p.x, p.z, l.x, l.z) > 1.6) continue;
      l.got = true;
      l.mesh.visible = false;
      game.audio.sfx('coin');
      const n = R.litter.filter((q) => q.got).length;
      game.hud.toast(`Sampah terpungut ${n}/10`);
      if (n === 10) {
        game.litter = false;
        game.save.stats.litter = true;
        game.earn(30000);
        game.hud.banner('MALIOBORO BERSIH', 'Jogja berterima kasih · +Rp30.000');
        game.persist();
      }
    }
  }
}

// ---------------- Foto ----------------
export function photoTargets(game, R) {
  const list = {
    city: [['Tugu', 0, 8, -180, 90], ['Kraton', 0, 4, 148, 80], ['Taman Sari', -111, 3, 204, 80], ['Benteng Vredeburg', 18, 3, 46, 60], ['Beringin Kembar', 0, 5, 264, 70]],
    borobudur: [['Stupa Induk', 0, 19, 0, 120]],
    prambanan: [['Candi Siwa', 0, 20, 0, 140]],
    merapi: [['Puncak Merapi', 0, 185, -470, 900]],
    paris: [['Gumuk Pasir', -56, 4, -50, 120]],
  };
  R.photoSpots = list[R.id] || [];
}

export function snap(game) {
  const cam = game.camera;
  cam.updateMatrixWorld();
  const v = new THREE.Vector3();
  let got = null;
  for (const [name, x, y, z, max] of game.region.photoSpots) {
    v.set(x, y, z);
    const d = v.distanceTo(cam.position);
    v.project(cam);
    if (v.z < 1 && Math.abs(v.x) < 0.6 && Math.abs(v.y) < 0.8 && d < max) { got = name; break; }
  }
  game.audio.sfx('shutter');
  game.flash();
  // render lalu salin di tick yang sama agar buffer masih berisi gambar
  game.post.render(game.sky.night);
  try {
    const c = document.createElement('canvas');
    c.width = 240;
    c.height = 150;
    const src = game.renderer.domElement;
    const k = Math.max(240 / src.width, 150 / src.height);
    c.getContext('2d').drawImage(src, (240 - src.width * k) / 2, (150 - src.height * k) / 2, src.width * k, src.height * k);
    if (got) game.album[got] = c.toDataURL('image/jpeg', 0.7);
  } catch { /* foto tetap dihitung */ }
  if (!got) return game.hud.toast('Bagus, tapi bukan objek buruan. Lihat daftar di Buku Jejak → Koleksi.');
  if (game.save.photos.includes(got)) return game.hud.toast(`${got} sudah ada di album. Foto diperbarui.`);
  game.save.photos.push(got);
  game.earn(10000);
  game.hud.toast(`Foto "${got}" masuk album · +Rp10.000 (${game.save.photos.length}/${PHOTO_SPOTS.length})`, 'good');
  const spot = PHOTO_SPOTS.find((s) => s[1] === got);
  if (spot) game.unlockFact(spot[2]);
  game.persist();
}

// ---------------- Masangin ----------------
export function startMasangin(game) {
  if (game.run || game.player.vehicle) return game.hud.toast(game.run ? 'Selesaikan misimu dulu.' : 'Turun dari kendaraan dulu.');
  game.teleport(0, 237, 0);
  const cover = el('div', 'blind', '<p>Mata tertutup. Tahan <b>maju</b>, koreksi dengan <b>kiri/kanan</b>.<br>Dengarkan arahan Pakdhe.</p><span></span>');
  game.hud.root.append(cover);
  game.masangin = { cover, t: 0, say: 2, bias: (Math.random() < 0.5 ? -1 : 1) * 0.11, walk: 0 };
}
export function updateMasangin(game, dt) {
  const M = game.masangin;
  if (!M) return false;
  const pl = game.player, ax = game.input.axis();
  M.t += dt;
  M.say -= dt;
  const moving = ax.y > 0.2;
  pl.yaw += (-ax.x * 0.9 + (moving ? M.bias + Math.sin(M.t * 0.8) * 0.09 : 0)) * dt;
  const sp = moving ? 2.8 : 0;
  pl.x += Math.sin(pl.yaw) * sp * dt;
  pl.z += Math.cos(pl.yaw) * sp * dt;
  pl.speed = sp;
  pl.mesh.userData.animate(dt, sp);
  pl.mesh.position.set(pl.x, pl.y, pl.z);
  pl.mesh.rotation.y = pl.yaw;
  if (M.say <= 0) {
    M.say = 2.4;
    const want = Math.atan2(-pl.x, 268 - pl.z);
    let err = want - pl.yaw;
    err = Math.atan2(Math.sin(err), Math.cos(err));
    const text = Math.abs(err) < 0.09 ? '"Terus, sudah lurus."' : err > 0 ? '"Sedikit ke KIRI, Le."' : '"Sedikit ke KANAN, Le."';
    M.cover.querySelector('span').textContent = 'Pakdhe: ' + text;
    game.audio.metal(err > 0.09 ? 300 : err < -0.09 ? 520 : 396, 0, 0.12);
  }
  const end = (ok, msg) => {
    M.cover.remove();
    game.masangin = null;
    if (ok) {
      game.audio.sfx('win');
      if (!game.save.stats.masangin) game.earn(30000);
      game.save.stats.masangin = true;
      game.hud.banner('MASANGIN BERHASIL', 'Langkahmu lurus di antara dua beringin');
      game.unlockFact('beringin');
      game.persist();
    } else {
      game.audio.sfx('fail');
      game.hud.toast(msg, 'bad');
    }
  };
  if (pl.z >= 264) end(Math.abs(pl.x) < 4.6, 'Meleset dari celah beringin. Coba lagi!');
  else if (Math.abs(pl.x) > 16 || pl.z < 225 || M.t > 60) end(false, 'Kamu berjalan menyimpang. Coba lagi!');
  return true;
}
