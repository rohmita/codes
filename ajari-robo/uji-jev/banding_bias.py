"""python3 banding_bias.py pilih | uji <versi> <ulang>"""
import json, sys, urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
import jalankan, rubrik_bias as rb
from analisis_util import kappa
F = jalankan.D / "hasil_bias.jsonl"; Q = ["ragam", "sebab", "tindakan"]
def muat(f):
    for b in (jalankan.D / f).read_text().splitlines():
        p = b.split("|")
        if b[0] != "#" and p[1] == "bias": yield dict(id=p[0], gagasan=p[2], mis=p[3], teks=p[4])
def panggil(t):
    k, v, u = t
    for _ in range(3):
        try:
            d = json.load(urllib.request.urlopen(urllib.request.Request(jalankan.URL, json.dumps(rb.permintaan(k["teks"], v)).encode(), {"Content-Type": "application/json", "User-Agent": "uji-jev/1"}), timeout=40))
            if d["ok"]: return dict(id=k["id"], versi=v, ulang=u, model=d["model"], hasil=d["results"])
        except Exception as e: err = e
    raise err
def main():
    if sys.argv[1] == "pilih": K = list(muat("korpus.txt")) + list(muat("korpus_baru.txt")); T = [(k, v, 0) for k in K for v in ("v2", "A", "B", "C", "D")]
    else: K = list(muat("korpus_bias_uji.txt")); T = [(k, "v2", 0) for k in K] + [(k, sys.argv[2], u) for u in range(int(sys.argv[3])) for k in K] + [(dict(k, teks=f(k["teks"], k["id"])), sys.argv[2], n) for n, f in (("typo", jalankan.typo), ("gaul", lambda t, _: jalankan.gaul(t))) for k in K]
    R = {(r["id"], r["versi"], r["ulang"]): r["hasil"] for r in map(json.loads, F.open())} if F.exists() else {}
    with F.open("a") as f, ThreadPoolExecutor(4) as ex:
        for r in ex.map(panggil, [t for t in T if (t[0]["id"], t[1], t[2]) not in R]):
            f.write(json.dumps(r, ensure_ascii=False) + "\n"); R[r["id"], r["versi"], r["ulang"]] = r["hasil"]
    for v in dict.fromkeys(t[1] for t in T):
        p, m, miss, per = [], [], [], defaultdict(list); rev = Counter()
        for k in K:
            h = R[k["id"], v, 0]; g = rb.baca(h, v); m.append((k["mis"], rb.baca_mis(h, v)))
            for n, q in enumerate(Q):
                a = k["gagasan"][n] == "1"; p.append((a, g[q])); per[q].append(a == g[q]); rev[h[q]["needs_review"], a == g[q]] += 1
                if a != g[q]: miss.append((k["id"], q, "+" if g[q] else "-", h[q]["value"], round(h[q]["confidence"]), "R" if h[q]["needs_review"] else ""))
        c = Counter(p)
        print(f"{v}: gagasan {sum(a==b for a,b in p)}/{len(p)} kappa {kappa(p):.2f} salah-ya {c[False,True]} salah-tidak {c[True,False]} | " + ", ".join(f"{q} {sum(x)}/{len(x)}" for q, x in per.items()) + f" | miskonsepsi {sum(a==b for a,b in m)}/{len(m)} kappa {kappa(m):.2f} | salah tanpa review {rev[False,False]}, benar ditandai {rev[True,True]}")
        print("   ", miss); print("    mis:", [(k["id"], b) for k, (a, b) in zip(K, m) if a != b])
        U = sorted({t[2] for t in T if t[1] == v and isinstance(t[2], int)})
        if len(U) > 1:
            s = [len({str(rb.baca(R[k["id"], v, u], v)[q]) for u in U}) == 1 for k in K for q in Q] + [len({rb.baca_mis(R[k["id"], v, u], v) for u in U}) == 1 for k in K]
            print(f"    konsisten di {len(U)} ulangan: {sum(s)}/{len(s)}")
        for n in ("typo", "gaul"):
            kk = [t[0] for t in T if t[1] == v and t[2] == n]; asl = {k["id"]: k["teks"] for k in K}
            kk = [k for k in kk if k["teks"].lower() != asl[k["id"]].lower()]
            if kk: print(f"    {n}: sama", sum(rb.baca(R[k["id"], v, n], v)[q] == rb.baca(R[k["id"], v, 0], v)[q] for k in kk for q in Q) + sum(rb.baca_mis(R[k["id"], v, n], v) == rb.baca_mis(R[k["id"], v, 0], v) for k in kk), "/", 4 * len(kk))
main()
