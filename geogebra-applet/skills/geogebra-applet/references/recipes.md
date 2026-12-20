# Resep applet untuk modul interaktif

Semua contoh dijalankan dengan `python3 scripts/ggbapplet.py --spec <file>.json -o <folder>`
atau dengan argumen `--cmd`. Nama perintah memakai bahasa Inggris.

## 1. Pengaruh parameter (slider) — fungsi kuadrat
```json
{"title":"f(x)=a(x-h)²+k","commands":[
 "a=Slider(-3,3,0.1)","h=Slider(-4,4,0.5)","k=Slider(-4,4,0.5)","a=1","h=0","k=0",
 "f(x)=a(x-h)^2+k","V=(h,k)","SetCaption(V,\"Puncak\")","ShowLabel(V,true)","SetLabelMode(V,3)"],
 "window":[-6,6,-5,7],"colors":{"f":"biru","V":"merah"},"watch":["a","h","k"]}
```

## 2. Geometri: titik bisa digeser, besaran tampil
```json
{"title":"Jumlah sudut segitiga","commands":[
 "A=(0,0)","B=(6,0)","C=(2,4)","t=Polygon(A,B,C)",
 "α=Angle(B,A,C)","β=Angle(C,B,A)","γ=Angle(A,C,B)",
 "Text(\"α + β + γ = \"+(α+β+γ)/°+\"°\",(0.2,5),true,true)"],
 "window":[-1,7,-1,6],"colors":{"t":"jingga"},"grid":false,"capture":4}
```

## 3. Fungsi trigonometri, jendela tak 1:1
```json
{"commands":["A=Slider(0.5,3,0.1)","A=1","B=Slider(0.5,4,0.5)","B=1","f(x)=A sin(B x)"],
 "window":[-6.3,6.3,-3.5,3.5],"window_mode":"exact"}
```

## 4. Eksplorasi bebas dengan alat terbatas
```bash
python3 scripts/ggbapplet.py --cmd 'A=(0,0); B=(4,0)' --custom-toolbar "0 | 1 | 15 | 34 10 | 5" -o konstruksi
```

## 5. Siswa mengetik fungsi sendiri
```bash
python3 scripts/ggbapplet.py --sidebar --keyboard --app graphing -o eksplorasi-fungsi
```

## 6. Animasi
```bash
python3 scripts/ggbapplet.py --cmd 't=Slider(0,2pi,0.01); P=(cos(t),sin(t)); c=Circle((0,0),1); s=Segment((0,0),P)' \
  --window -2 2 -1.5 1.5 --on-load-js 'api.setAnimating("t",true); api.startAnimation();' -o lingkaran-satuan
```

## 7. 3D
```bash
python3 scripts/ggbapplet.py --view 3d --cmd 'a=Slider(1,4,0.5); a=2; b=Cube((0,0,0),(a,0,0))' --window -1 5 -1 5 -1 5 -o kubus
```

## 8. Kuis kecil: periksa jawaban dari halaman induk
Applet dengan `--watch P`. Halaman modul:
```html
<script>
window.addEventListener("message", e => {
  const d = e.data; if (d?.source !== "ggb-applet" || d.type !== "update" || d.name !== "P") return;
  document.getElementById("umpan").textContent =
    (Math.abs(d.x - 2) < 0.1 && Math.abs(d.y - 3) < 0.1) ? "Benar! 🎉" : "Geser P ke (2, 3)";
});
</script>
<p id="umpan">Geser P ke (2, 3)</p>
```

## 9. Beberapa applet dalam satu laman modul
Buat satu folder per applet, lalu satu `<iframe>` per applet. Untuk laman yang panjang, pakai
`loading="lazy"` (sudah ada di snippet) atau `--play-button` agar tidak semua applet dimuat sekaligus.
