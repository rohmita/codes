#!/usr/bin/env node
// Uji asap untuk pelajaran web-learning-app.
// Pakai: node smoke.js <path/index.html> [folder-output]
// - memuat halaman, mencatat error konsol/halaman
// - mencoba menyelesaikan setiap langkah secara otomatis bila bisa (klik opsi, isi jawaban
//   tidak mungkin ditebak, jadi skrip hanya MEMBUKA tiap langkah lewat state tersimpan)
// - menyimpan tangkapan layar setiap langkah (terang), langkah 1 gelap, dan langkah 1 di HP 375px
// Untuk menguji bahwa setiap langkah BISA diselesaikan, tulis klik-lewat khusus pelajaran
// (lihat contoh pola di SKILL.md: klik opsi benar, isi #n input, seret .tile ke .tray, lalu klik #next {force:true}).
const {chromium}=require('playwright');
const path=require('path'),fs=require('fs');
(async()=>{
  const file=path.resolve(process.argv[2]||'index.html'),out=path.resolve(process.argv[3]||'smoke-out');
  fs.mkdirSync(out,{recursive:true});
  const b=await chromium.launch(),errs=[];
  const ctx=await b.newContext({viewport:{width:820,height:900}});const p=await ctx.newPage();
  p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>m.type()==='error'&&errs.push('console: '+m.text()));
  const url='file://'+file;await p.goto(url);await p.waitForTimeout(700);
  const n=await p.evaluate(()=>document.querySelectorAll('#prog button').length);
  // buka semua langkah dengan menandai state, lalu kunjungi satu per satu
  const key=await p.evaluate(()=>{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);try{const v=JSON.parse(localStorage.getItem(k));if(v&&'step' in v)return k}catch(e){}}return null});
  for(let i=0;i<n;i++){
    if(key)await p.evaluate(([k,i,n])=>localStorage.setItem(k,JSON.stringify({step:i,max:n-1,solved:{},first:{}})),[key,i,n]);
    await p.reload();await p.waitForTimeout(600);
    const over=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
    if(over)errs.push(`langkah ${i+1}: scroll horizontal`);
    await p.screenshot({path:path.join(out,`step${String(i+1).padStart(2,'0')}.png`),fullPage:true});
  }
  if(key)await p.evaluate(k=>localStorage.removeItem(k),key);
  await p.emulateMedia({colorScheme:'dark'});await p.reload();await p.waitForTimeout(600);
  await p.screenshot({path:path.join(out,'dark.png')});
  const m=await b.newPage({viewport:{width:375,height:740}});m.on('pageerror',e=>errs.push('mobile: '+e.message));
  await m.goto(url);await m.waitForTimeout(600);
  if(await m.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))errs.push('HP 375px: scroll horizontal');
  await m.screenshot({path:path.join(out,'mobile.png')});
  await b.close();
  console.log(`langkah: ${n}\ntangkapan layar: ${out}\n`+(errs.length?'MASALAH:\n'+errs.join('\n'):'OK: tidak ada error'));
  process.exit(errs.length?1:0);
})();
