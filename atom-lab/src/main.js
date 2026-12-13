// ===== Beranda, rute, kuis =====
const TERMS=[['Nomor massa','A = Z + N','proton + neutron di inti','pink'],['Muatan ion','muatan = p − e','kation lepas e, anion terima e','pink'],
 ['Kekekalan massa','m sebelum = m sesudah','atom hanya ditata ulang','amber'],['Muatan per massa','v = E / B','medan listrik dan magnet seimbang','green'],
 ['Tingkat energi','Eₙ = −13,6 / n² eV','hanya nilai tertentu yang boleh','violet'],['Energi foton','E = 1240 / λ (eV, nm)','beda tingkat → warna garis','violet'],
 ['Isi kulit maksimum','2n²','K 2, L 8, M 18','sky'],['Isi subkulit','s² p⁶ d¹⁰ f¹⁴','1 orbital ≤ 2 elektron','amber']];
const STEPS=[['dalton','1803','Dalton','Bola pejal yang tidak bisa dibagi; reaksi menata ulang atom','amber'],['thomson','1897','Thomson','Roti kismis: elektron negatif dalam bola positif','green'],
 ['rutherford','1911','Rutherford','Inti kecil, padat, positif; sebagian besar atom ruang kosong','pink'],['bohr','1913','Bohr','Elektron hanya pada tingkat energi tertentu','violet'],
 ['orbital','1926','Schrödinger','Awan elektron: posisi berupa peluang','sky']];
const QUIZ=[
 {q:'Atom natrium (11 proton) menjadi ion Na⁺ karena…',o:['Menerima 1 proton','Melepas 1 elektron','Melepas 1 neutron'],a:1,x:'Jumlah proton tetap 11. Elektron tinggal 10, jadi muatannya 11 − 10 = +1.',lab:'susun'},
 {q:'Karbon-12 dan karbon-14 berbeda pada jumlah…',o:['Proton','Elektron','Neutron'],a:2,x:'Keduanya punya 6 proton (tetap karbon). C-14 punya 8 neutron, C-12 punya 6. Itulah isotop.',lab:'susun'},
 {q:'Pada percobaan Rutherford, sebagian besar partikel alfa lewat lurus. Artinya…',o:['Atom sebagian besar ruang kosong','Lempeng emas berlubang','Partikel alfa tidak bermuatan'],a:0,x:'Hanya sedikit yang mendekati inti yang sangat kecil; mereka yang dibelokkan tajam.',lab:'rutherford'},
 {q:'Sinar katode membelok ke arah pelat positif. Kesimpulannya…',o:['Sinar itu bermuatan negatif','Sinar itu tidak bermuatan','Sinar itu bermuatan positif'],a:0,x:'Muatan berlawanan tarik-menarik. Thomson menyebut partikel ini elektron.',lab:'thomson'},
 {q:'Spektrum gas hidrogen berupa garis-garis warna tertentu, bukan pelangi utuh, karena…',o:['Elektron hanya punya tingkat energi tertentu','Gas hidrogen berwarna','Kaca tabung menyaring warna'],a:0,x:'Setiap garis = selisih dua tingkat energi. Energi lain tidak mungkin dipancarkan.',lab:'bohr'},
 {q:'2 g hidrogen bereaksi habis dengan 16 g oksigen. Massa air yang terbentuk…',o:['16 g','18 g','Lebih dari 18 g'],a:1,x:'Atom hanya ditata ulang, tidak hilang atau muncul. Massa sebelum = massa sesudah.',lab:'dalton'},
 {q:'Susunan elektron kalium (Z = 19) per kulit adalah…',o:['2 8 9','2 8 8 1','2 8 7 2'],a:1,x:'Subkulit 4s berenergi lebih rendah daripada 3d, jadi elektron ke-19 masuk kulit N.',lab:'konfigurasi'},
 {q:'Menurut model mekanika kuantum, posisi elektron…',o:['Selalu tepat di lintasan Bohr','Hanya bisa dinyatakan sebagai peluang','Diam di samping inti'],a:1,x:'Setiap pengukuran memberi tempat berbeda; yang bisa dihitung adalah pola peluangnya (orbital).',lab:'orbital'}];
let score=0;
function home(){const P=PAL?.()||[];
 $('#cards').innerHTML=LABS.map(l=>`<a class="card" href="#${l.id}" style="--c:var(--${l.col})"><div class="pv"><span class="tag">${l.lvl}</span><canvas data-k="${l.id}" aria-hidden="true"></canvas></div><h3>${l.name} <i>→</i></h3><p>${l.card}</p></a>`).join('');
 $('#anBody').innerHTML=LABS.map(l=>`<tr><td><a href="#${l.id}" style="--c:var(--${l.col})"><span class="dot"></span>${l.name}</a><small>${l.lvl}</small></td><td>${l.an[0].replace(/^Salah paham: /,'').replace(/^./,c=>c.toUpperCase())}</td><td>${l.an[1]}</td><td>${l.an[2]}</td></tr>`).join('');
 stackL($('.an'));
 $('#timeline').innerHTML=STEPS.map(([id,y,n,d,c])=>`<a href="#${id}" style="--c:var(--${c})"><i>${y}</i><b>${n}</b><span>${d}</span></a>`).join('');
 $('#terms').innerHTML=TERMS.map(([b,c,s,col])=>`<div style="--c:var(--${col})"><b>${b}</b><code>${c}</code><span>${s}</span></div>`).join('');
 $('#tabs').innerHTML=LABS.map(l=>`<a href="#${l.id}" data-k="${l.id}" style="--c:var(--${l.col})"><i></i>${l.short}</a>`).join('');
 $('#quiz').innerHTML=QUIZ.map((q,i)=>`<div class="q" data-i="${i}"><p>${i+1}. ${q.q}</p><div class="opts">${q.o.map((o,j)=>`<button data-j="${j}">${o}</button>`).join('')}</div><div class="qx" hidden></div></div>`).join('')}
$('#quiz').addEventListener('click',e=>{const b=e.target.closest('.opts button');if(!b)return;const box=b.closest('.q'),q=QUIZ[+box.dataset.i];if(box.dataset.done)return;box.dataset.done=1;
 const ok=+b.dataset.j===q.a;box.querySelectorAll('.opts button').forEach((x,j)=>{if(j===q.a)x.classList.add('ok');else if(x===b)x.classList.add('no')});if(ok)score++;$('#score').textContent=score+' / '+QUIZ.length;
 const L=LABS.find(l=>l.id===q.lab);const x=box.querySelector('.qx');x.hidden=false;x.innerHTML=(ok?'<b style="color:var(--green)">Tepat.</b> ':'<b style="color:var(--red)">Belum tepat.</b> ')+q.x+` <a href="#${L.id}" style="color:var(--${L.col});font-weight:700">Buktikan di ${L.name} →</a>`});
function previews(){$$('.pv canvas').forEach(c=>{const L=LABS.find(l=>l.id===c.dataset.k),r=c.getBoundingClientRect();if(!r.width)return;c.width=r.width*dpr();c.height=r.height*dpr();const x=c.getContext('2d');x.setTransform(dpr(),0,0,dpr(),0,0);x.save();x.translate(0,8);L.pv(x,r.width,r.height-8);x.restore()})}
function route(){const id=location.hash.slice(1),L=LABS.find(l=>l.id===id);$('#home').hidden=!!L;$('#lab').hidden=!L;
 if(L){if(cur!==L)openLab(L);else resize()}else{cur?.leave?.();cur=null;previews()}window.scrollTo(0,0)}
addEventListener('hashchange',route);
addEventListener('keydown',e=>{if(e.code!=='Space'||!cur||$('#lab').hidden||e.target.closest('button,input,a,dialog'))return;if(cur.space){e.preventDefault();cur.space()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)cur?.leave?.()});
$('#guideBtn').addEventListener('click',()=>$('#guide').showModal());
new MutationObserver(()=>{readColors();previews();inval()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','class','style']});
new ResizeObserver(()=>{if(!$('#home').hidden)previews()}).observe($('#cards'));
readColors();home();route();requestAnimationFrame(loop);
document.fonts?.ready.then(()=>{previews();inval()});
