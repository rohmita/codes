#!/usr/bin/env python3
"""Gabungkan src/ menjadi satu berkas: across-universe.html (font & pustaka tertanam, jalan luring)."""
import base64, pathlib
R = pathlib.Path(__file__).parent; S = R / "src"
F = {"shrikhand":"shrikhand","abril":"abril-fatface","monoton":"monoton","unifraktur":"unifrakturcook","special":"special-elite","pinyon":"pinyon-script","yatra":"yatra-one","codystar":"codystar","limelight":"limelight","anton":"anton","fredericka":"fredericka-the-great","megrim":"megrim","cormorant":"cormorant","bungee":"bungee-shade","ui":"alegreya-sans"}
fonts = "\n".join(f"@font-face{{font-family:{k};src:url(data:font/woff2;base64,{base64.b64encode((S/'fonts'/(v+'.woff2')).read_bytes()).decode()}) format('woff2')}}" for k, v in F.items())
app = "\n".join((S/f).read_text() for f in ("util.js","scenes.js","engine.js","audio.js","app.js"))
lic = "/* mp4-muxer 5.2.2\n" + (S/"vendor/mp4-muxer.LICENSE").read_text() + "*/\n"
h = (S/"template.html").read_text()
for k, v in (("/*FONTS*/", fonts), ("/*VENDOR*/", lic + (S/"vendor/mp4-muxer.js").read_text()), ("/*APP*/", app)): h = h.replace(k, v, 1)
(R/"across-universe.html").write_text(h); print(len(h)//1024, "KB")
