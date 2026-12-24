// Menyisipkan CSS/JS bersama ke tiap halaman sehingga hasilnya satu file HTML mandiri. Pakai: node build.mjs
import fs from 'fs';
const src=new URL('./src/',import.meta.url);
for(const n of ['klinik-nalar','dokter-muda','materi-bercabang']){
  const h=fs.readFileSync(new URL(n+'.html',src),'utf8').replace(/\/\*@sisip (\S+)\*\//g,(_,x)=>fs.readFileSync(new URL(x,src),'utf8').trim());
  fs.writeFileSync(new URL('./'+n+'.html',import.meta.url),h);console.log(n+'.html',(h.length/1024).toFixed(0)+' KB');
}
