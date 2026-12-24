"""Banding rubrik v1 dan v2: korpus lama (60, sudah dipakai merancang v2) dan jawaban baru (24)."""
import json, urllib.request
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import jalankan, rubrik, analisis_util as u
F = jalankan.D / "hasil_banding.jsonl"
K = [dict(k, set="lama") for k in jalankan.korpus()]
for b in (jalankan.D / "korpus_baru.txt").read_text().splitlines():
    if b[0] != "#":
        i, bab, g, m, t = b.split("|"); K.append(dict(id=i, bab=bab, gagasan=g, miskonsepsi=m, asli=t, set="baru"))
def panggil(t):
    k, v = t
    for _ in range(3):
        try:
            d = json.load(urllib.request.urlopen(urllib.request.Request(jalankan.URL, json.dumps(rubrik.permintaan(k["bab"], k["asli"], v)).encode(), {"Content-Type": "application/json", "User-Agent": "uji-jev/1"}), timeout=40))
            if d["ok"]: return dict(id=k["id"], set=k["set"], rubrik=v, model=d["model"], hasil=d["results"])
        except Exception as e: err = e
    raise err
if __name__ == "__main__":
    if not F.exists():
        T = [(k, v) for k in K for v in ("v1", "v2")]
        with ThreadPoolExecutor(4) as ex: rs = list(ex.map(panggil, T))
        F.write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in rs))
    R = {(r["id"], r["rubrik"]): r["hasil"] for r in map(json.loads, F.open())}
    for s in ("lama", "baru"):
        for v in ("v1", "v2"):
            p, m, miss = [], [], []
            for k in (k for k in K if k["set"] == s):
                h = R[k["id"], v]
                for n, q in enumerate(rubrik.BAB[k["bab"]]["gagasan"]):
                    a, j = k["gagasan"][n] == "1", h[q]["value"]; p.append((a, j))
                    if a != j: miss.append((k["id"], q, "salah-ya" if j else "salah-tidak", h[q]["confidence"], "R" if h[q]["needs_review"] else ""))
                m.append((k["miskonsepsi"], h["miskonsepsi"]["value"]))
            c = Counter(p)
            print(f"{s} {v}: gagasan sesuai {sum(a==b for a,b in p)}/{len(p)} kappa {u.kappa(p):.2f}, salah-ya {c[False,True]}, salah-tidak {c[True,False]} | miskonsepsi {sum(a==b for a,b in m)}/{len(m)} kappa {u.kappa(m):.2f}")
            if v == "v2" or s == "baru": print("   ", miss)
