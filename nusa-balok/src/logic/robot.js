// Robot penambang: menjalankan program blok perintah, satu aksi per langkah.
import { B } from './blocks.js';
import { ARAH } from './world.js';

export const PERINTAH = {
  maju: { nama: 'Maju' },
  kiri: { nama: 'Belok kiri' },
  kanan: { nama: 'Belok kanan' },
  naik: { nama: 'Naik' },
  turun: { nama: 'Turun' },
  gali: { nama: 'Gali depan' },
  galiBawah: { nama: 'Gali bawah' },
  ulang: { nama: 'Ulangi', wadah: true },
  jikaBijih: { nama: 'Jika depan bijih', wadah: true },
  jikaPadat: { nama: 'Jika depan ada balok', wadah: true },
};
export const BATAS_LANGKAH = 400;

export function hitungBlokPerintah(program) {
  return program.reduce((n, p) => n + 1 + (p.isi ? hitungBlokPerintah(p.isi) : 0), 0);
}

function* urut(program, lihat) {
  for (const p of program) {
    if (p.c === 'ulang') for (let k = 0; k < Math.min(50, p.n || 1); k++) yield* urut(p.isi || [], lihat);
    else if (p.c === 'jikaBijih' || p.c === 'jikaPadat') {
      yield { c: 'periksa' };
      const id = lihat();
      if (p.c === 'jikaBijih' ? id === B.BIJIH : id !== B.UDARA && id !== B.AIR) yield* urut(p.isi || [], lihat);
    } else yield { c: p.c };
  }
}

// bot: {x,y,z,arah}. gali(x,y,z) disediakan permainan dan mengembalikan id yang tergali.
export function* jalankanRobot(w, bot, program, gali) {
  const depan = () => [bot.x + ARAH[bot.arah][0], bot.y, bot.z + ARAH[bot.arah][2]];
  const kosong = (x, y, z) => w.di(x, y, z) && (w.get(x, y, z) === B.UDARA || w.get(x, y, z) === B.BIBIT);
  const jatuh = () => { while (bot.y > 1 && kosong(bot.x, bot.y - 1, bot.z)) bot.y--; };
  let n = 0;
  for (const { c } of urut(program, () => w.get(...depan()))) {
    if (++n > BATAS_LANGKAH) { yield { selesai: false, pesan: 'Program terlalu panjang, robot berhenti.' }; return; }
    let pesan = null;
    let dapat = null;
    if (c === 'kiri') bot.arah = (bot.arah + 3) % 4;
    else if (c === 'kanan') bot.arah = (bot.arah + 1) % 4;
    else if (c === 'maju' || c === 'naik' || c === 'turun') {
      const [x, , z] = depan();
      const y = bot.y + (c === 'naik' ? 1 : c === 'turun' ? -1 : 0);
      if (kosong(x, y, z)) { bot.x = x; bot.y = y; bot.z = z; jatuh(); }
      else pesan = 'Jalan terhalang.';
    } else if (c === 'gali' || c === 'galiBawah') {
      const [x, y, z] = c === 'gali' ? depan() : [bot.x, bot.y - 1, bot.z];
      dapat = gali(x, y, z);
      if (dapat === null) pesan = 'Tidak ada yang bisa digali.';
      jatuh();
    }
    yield { c, pesan, dapat };
  }
  yield { selesai: true };
}
