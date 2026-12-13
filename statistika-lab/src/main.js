// ===== Beranda, rute, kuis =====
const TERMS=[['Rata-rata','x̄ = Σx / n','titik seimbang data','amber'],['Median','data ke-(n + 1)/2','nilai tengah setelah diurutkan','green'],
 ['Jangkauan antarkuartil','H = Q3 − Q1','lebar 50% data tengah','green'],['Simpangan baku','s = √(Σ(x − x̄)² / n)','sisi persegi rata-rata','violet'],
 ['Rata-rata data kelompok','x̄ = Σfᵢxᵢ / Σfᵢ','memakai titik tengah kelas','sky'],['Peluang empiris','f/n → P(A)','makin dekat bila n besar','amber'],
 ['Koefisien korelasi','r = Sxy / √(Sxx · Syy)','−1 ≤ r ≤ 1','pink'],['Binomial ke normal','μ = np, σ = √(np(1 − p))','bentuk lonceng','green']];
const QUIZ=[
 {q:'Data: 2, 3, 3, 4, 18. Ukuran pemusatan mana yang paling mewakili sebagian besar data?',o:['Mean','Median','Jangkauan'],a:1,x:'Pencilan 18 menarik mean menjadi 6, padahal empat data lain ≤ 4. Median 3 tidak terganggu.',lab:'pusat'},
 {q:'Semua nilai ulangan sekelas ditambah 5 poin. Simpangan bakunya…',o:['Bertambah 5','Tetap','Dikali 5'],a:1,x:'Semua data bergeser bersama, jaraknya ke rata-rata tidak berubah. Coba slider c.',lab:'simpangan'},
 {q:'Sebuah koin dilempar 10 kali dan muncul 7 Angka. Kesimpulan yang tepat?',o:['Koin pasti berat sebelah','Masih wajar untuk 10 lemparan','Lemparan berikutnya pasti Gambar'],a:1,x:'Dengan sedikit percobaan, frekuensi relatif bisa jauh dari 1/2. Koin juga tidak punya ingatan.',lab:'peluang'},
 {q:'Dari 36 murid, 9 memilih futsal. Berapa sudut juring futsal pada diagram lingkaran?',o:['9°','36°','90°'],a:2,x:'9/36 × 360° = 90°, tepat seperempat lingkaran.',lab:'sajian'},
 {q:'Korelasi jam main gim dan nilai adalah r = −0,9. Artinya…',o:['Main gim pasti menurunkan nilai','Ada hubungan linear negatif yang kuat','Tidak ada hubungan'],a:1,x:'r mengukur kekuatan pola linear, bukan sebab-akibat. Bisa saja ada faktor lain.',lab:'korelasi'},
 {q:'Ukuran sampel acak diperbesar dari 10 menjadi 40. Sebaran rata-rata sampel…',o:['Tetap','Menyempit kira-kira setengahnya','Melebar'],a:1,x:'Sebaran x̄ ≈ σ/√n. √40 = 2 × √10, jadi sebarannya kira-kira setengah.',lab:'sampel'}];
let score=0;
function home(){const P=PAL?.()||[];
 $('#cards').innerHTML=LABS.map(l=>`<a class="card" href="#${l.id}" style="--c:var(--${l.col})"><div class="pv"><span class="tag">${l.lvl}</span><canvas data-k="${l.id}" aria-hidden="true"></canvas></div><h3>${l.name} <i>→</i></h3><p>${l.card}</p></a>`).join('');
 $('#anBody').innerHTML=LABS.map(l=>`<tr><td><a href="#${l.id}" style="--c:var(--${l.col})"><span class="dot"></span>${l.name}</a><small>${l.lvl}</small></td><td>${l.an[0].replace(/^Salah paham: /,'').replace(/^./,c=>c.toUpperCase())}</td><td>${l.an[1]}</td><td>${l.an[2]}</td></tr>`).join('');
 stackL($('.an'));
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
