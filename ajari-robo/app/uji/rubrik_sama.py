"""Isi permintaan aplikasi harus identik dengan yang dipakai di uji-jev."""
import json, re, sys
from pathlib import Path
sys.dont_write_bytecode = True
A = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(A / "uji-jev"))
import rubrik, rubrik_bias
R = json.loads(re.search(r"^const RUBRIK = (\{.*\});$", (A / "ajari-robo.html").read_text(), re.M)[1])
t = 'Kamu cuma tahu "kantin", jadi salah'
for bab, asli in (("bias", rubrik_bias.permintaan(t, "D")), ("halusinasi", rubrik.permintaan("halusinasi", t, "v2"))):
    ok = {"state": R[bab]["depan"] + t + '"', "questions": R[bab]["pertanyaan"]} == {k: asli[k] for k in ("state", "questions")}
    print("LULUS" if ok else "GAGAL", "permintaan", bab, "identik"); assert ok
