"""Rakit buku menjadi satu HTML mandiri. Pakai: python3 build.py <folder_font>"""
import base64, pathlib, sys
H = pathlib.Path(__file__).parent; F = pathlib.Path(sys.argv[1])
b = lambda p: base64.b64encode(p.read_bytes()).decode()
face = lambda n, w, f: f"@font-face{{font-family:{n};font-weight:{w};src:url(data:font/woff2;base64,{b(F/f)})}}"
fonts = face("Andika",400,"andika-latin-400-normal.woff2")+face("Andika",700,"andika-latin-700-normal.woff2")+face("Baloo",800,"baloo-2-latin-800-normal.woff2")
def img(n, alt):
    p = H/n
    return f'<img src="data:image/jpeg;base64,{b(p)}" alt="{alt}">' if p.exists() else f'<div class="hilang">{alt}</div>'
no = 0
def story(c, big, *ps):
    global no; no += 1
    return f'<section class="p {c}"><p class="big">{big}</p><div class="t">{"".join(f"<p>{x}</p>" for x in ps)}</div><span class="no">{no}</span></section>'
P = []
P.append(f'<section class="p cover">{img("gambar-1.jpg","Naya melambaikan tangan kepada robot Tobi, ditemani kucingnya, Oyen")}<div class="ct"><h1>Tobi Tidak Pernah Lapar</h1><p>Cerita tentang robot cerdas dan makhluk hidup</p></div></section>')
P.append(story("biru","“Halo, Naya!”","Naya punya robot baru. Namanya Tobi.","Tobi bisa menjawab pertanyaan. Tobi bisa bernyanyi. Tobi juga bisa berbelok supaya tidak menabrak kursi.","“Wah, Tobi pintar sekali!” kata Naya. “Tobi pasti hidup, seperti aku!”"))
P.append(story("kuning","Nyam, nyam!","Sore itu, Naya makan pisang. Oyen si kucing makan ikan sampai habis.","Naya menyodorkan pisang kepada Tobi. “Ini untukmu.”","Tobi diam saja. Pisangnya tetap utuh.","“Aneh,” pikir Naya. “Tobi tidak pernah lapar.”"))
P.append(story("malam","Naik… turun…","Malam pun tiba. Oyen tidur di kaki Naya. Perutnya naik, lalu turun. Oyen sedang bernapas.","Naya menempelkan telinga ke badan Tobi. Ia menunggu lama sekali.","Badan Tobi tidak naik. Tidak turun juga.","“Tobi tidak bernapas,” bisik Naya."))
P.append(story("abu","Sepi.","Paginya, layar Tobi gelap.","“Halo, Tobi!” panggil Naya. Tobi tidak menjawab.","Mata Naya berkaca-kaca. Ia berlari mencari Ibu.","“Ibu, Tobi sakit!”"))
no += 1
P.append(f'<section class="p gbr">{img("gambar-2.jpg","Tobi mati dengan penutup badan terbuka; di dalamnya ada kabel, baterai, dan papan sirkuit")}<div class="t"><p>Ibu membuka penutup badan Tobi. “Coba lihat. Apa isinya?”</p><p>“Kabel. Baterai. Papan kecil,” jawab Naya. “Tidak ada perut. Tidak ada jantung.”</p><p>“Benar. Tobi tidak sakit. Baterainya habis. <b>Tobi adalah mesin.</b>”</p></div><span class="no">{no}</span></section>')
P.append(story("hijau","Kok bisa pintar?","“Tapi Tobi tahu ada kursi,” kata Naya.","“Itu karena <b>sensor</b>,” kata Ibu. “Sensor memberi tahu mesin apa yang ada di depannya.”","“Tobi juga bisa menjawabku!”","“Itu karena <b>program</b>. Program adalah perintah yang dibuat manusia untuk mesin.”"))
P.append(story("jingga","“Aku sayang Naya.”","Ibu mengisi baterai Tobi. Layarnya menyala lagi.","“Tobi, kamu sayang aku?” tanya Naya. “Aku sayang Naya,” jawab Tobi.","Naya menoleh kepada Ibu. “Tobi sungguh sayang?”","“Tobi bisa mengucapkan kata sayang,” kata Ibu. “Tapi Tobi tidak punya perasaan. Yang sayang kepadamu itu Ibu.”"))
P.append(story("biru","Dulu kecil, kini besar","Naya melihat foto lama. Dulu Oyen sekecil sepatu. Sekarang Oyen besar dan berat!","“Aku juga tumbuh,” kata Naya. “Bajuku yang dulu sudah sempit.”","Naya mengukur Tobi hari ini. Ia mengukurnya lagi bulan depan. Tinggi Tobi tetap sama.","Mesin tidak tumbuh."))
P.append(story("kuning","Naya tahu!","Oyen lapar, bernapas, dan tumbuh. Oyen makhluk hidup.","Tobi pintar dan berguna. Tapi Tobi mesin buatan manusia.","Naya menyimpan Tobi di rak dengan rapi. Lalu ia memeluk Oyen. Hangat!","“Kalau besar nanti,” kata Naya, “aku mau membuat robot sendiri.”"))
rows = [("Butuh makanan dan air","Ya","Tidak, butuh listrik"),("Bernapas","Ya","Tidak"),("Tumbuh besar","Ya","Tidak"),("Bisa punya anak","Ya","Tidak"),("Bisa merasa sedih atau sayang","Ya","Tidak"),("Dibuat manusia di pabrik","Tidak","Ya")]
P.append('<section class="p putih"><h2>Apa bedanya?</h2><table><tr><th></th><th>Oyen si kucing</th><th>Tobi si robot</th></tr>'+"".join(f'<tr><th>{a}</th><td class="{x[:1]}">{x}</td><td class="{y[:1]}">{y}</td></tr>' for a,x,y in rows)+'</table></section>')
P.append('<section class="p hijau main"><h2>Ayo jadi detektif!</h2><p>Mana yang makhluk hidup? Mana yang bukan? Tunjuk dan jelaskan alasanmu.</p><ul>'+"".join(f"<li>{x}</li>" for x in ["Ayam","Mobil mainan","Pohon mangga","Ponsel yang bisa bicara","Ikan","Robot penyapu lantai"])+'</ul><p><b>Coba di rumah:</b> tempelkan tangan di perutmu. Terasa naik dan turun? Sekarang tempelkan tangan pada mainan. Apa yang kamu rasakan?</p><p class="kecil">Jawaban. Makhluk hidup: ayam, pohon mangga, ikan. Bukan makhluk hidup: mobil mainan, ponsel, robot penyapu lantai. Pohon tidak berjalan, tetapi pohon butuh air, bernapas, dan tumbuh.</p></section>')
P.append('<section class="p putih ortu"><h2>Untuk Ayah, Ibu, dan Guru</h2><p><b>Gagasan utama:</b> bergerak, berbicara, dan tampak pintar belum berarti hidup. Robot cerdas bekerja dengan energi, sensor, dan program.</p><p><b>Bahan obrolan:</b></p><ol><li>Mengapa Naya mengira Tobi hidup?</li><li>Apa yang Naya temukan saat Tobi diberi pisang?</li><li>Tobi berkata “sayang”. Mengapa itu bukan perasaan?</li><li>Kalau sedang sedih, kepada siapa kamu bercerita?</li></ol><p><b>Saat anak memakai asisten suara atau AI:</b> sebut alat itu “mesin” atau “program”, dan ingatkan bahwa jawabannya bisa salah.</p><p><b>Keamanan:</b> membuka mainan elektronik dan baterai hanya dilakukan bersama orang dewasa.</p></section>')
CSS = """
@page{size:297mm 210mm;margin:0}*{box-sizing:border-box;margin:0}
body{background:#d5dee6;font-family:Andika,sans-serif;color:#14263b;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.w{container-type:inline-size;width:min(1100px,100%);margin:0 auto;padding:24px 0}
.p{position:relative;width:100cqw;height:70.707cqw;margin-bottom:24px;overflow:hidden;padding:6cqw 7cqw;font-size:2.45cqw;line-height:1.5;display:flex;flex-direction:column}
.big,h1,h2{font-family:Baloo,sans-serif;font-weight:800;line-height:1.05;text-wrap:balance}
.big{font-size:9.6cqw;margin-bottom:auto}.t{width:74cqw;margin-left:auto;font-size:3.05cqw;line-height:1.42}.t p+p{margin-top:.55em}
.no{position:absolute;left:7cqw;bottom:5.4cqw;font-weight:700}
.biru{background:#8fd0f2}.kuning{background:#ffd152}.malam{background:#1c2f57;color:#fff}.abu{background:#b9c3cd}.hijau{background:#9bdcb0}.jingga{background:#ffae7a}.putih{background:#fff}
.cover,.gbr{padding:0;background:#ffd152}.p img,.hilang{width:100%;height:49cqw;object-fit:cover;object-position:50% 45%;display:block;flex:none}.hilang{background:#789;color:#fff;padding:5cqw}
.ct{padding:2.6cqw 6cqw}.cover h1{font-size:7.4cqw}.cover p{font-size:2.5cqw}
.gbr{background:#fff}@media print,(min-width:701px){.gbr{flex-direction:row}.p.gbr img{width:56cqw;height:100%}.gbr .t{width:44cqw;margin:0;padding:6cqw 4cqw 0;font-size:3.05cqw}.gbr .no{left:auto;right:5cqw}}
h2{font-size:5.6cqw;margin-bottom:2.4cqw}
table{border-collapse:collapse;width:100%;font-size:2.3cqw}td,tr th{padding:1.35cqw 1.4cqw;text-align:left;border-bottom:2px solid #14263b}td.Y{background:#9bdcb0}td.T{background:#ffd9c2}
.main{gap:2cqw;font-size:2.2cqw}.main h2{margin:0}ul{list-style:none;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:1.4cqw}li{line-height:1.35}ul li{background:#fff;padding:2.2cqw 1.6cqw;font-weight:700;border-radius:1cqw}.kecil{font-size:1.75cqw;margin-top:auto}
.ortu{font-size:1.95cqw}.ortu>p{margin-bottom:.7em}ol{padding-left:1.4em;margin-bottom:1em}ol li{margin:.25em 0}
@media screen and (max-width:700px){.w{padding:0}.p{height:auto;min-height:82vh;margin:0;padding:32px 24px 64px;font-size:20px}.big{font-size:52px;padding-bottom:32px}.t,.gbr .t{width:auto;margin:0;font-size:20px}.gbr .t{padding:24px 24px 72px}.no{left:24px;bottom:20px}.cover,.gbr{padding:0;min-height:0}.p img{height:auto}.ct{padding:24px}.cover h1{font-size:44px}.cover p{font-size:19px}h2{font-size:36px;margin-bottom:16px}table{font-size:16px}td,tr th{padding:10px 8px}.main,.ortu{font-size:18px;gap:18px}ul{grid-template-columns:1fr 1fr;gap:10px}ul li{padding:14px}.kecil{font-size:16px}}
@media print{body{background:none}.w{width:297mm;padding:0}.p{width:297mm;height:210mm;margin:0;break-after:page}.p:last-child{break-after:auto}}
"""
(H/"tobi-tidak-pernah-lapar.html").write_text(f'<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tobi Tidak Pernah Lapar</title><style>{fonts}{CSS}</style></head><body><main class="w">{"".join(P)}</main></body></html>')
