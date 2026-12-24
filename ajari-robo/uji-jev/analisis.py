"""Analisis uji JEV (hanya pustaka standar). python3 analisis.py"""
import json, random, statistics as st
from collections import Counter, defaultdict
from pathlib import Path
import jalankan, rubrik
from analisis_util import kappa
D = Path(__file__).parent
K = {k["id"]: k for k in jalankan.korpus()}
semua = [json.loads(l) for l in (D / "hasil_mentah.jsonl").open()]
R = [r for r in semua if r["ok"] and r["rubrik"] == rubrik.VERSI]
G = {b: list(v["gagasan"]) for b, v in rubrik.BAB.items()}
kat = lambda i: G[K[i]["bab"]] + ["miskonsepsi"]
def acuan(i, q): return K[i]["miskonsepsi"] if q == "miskonsepsi" else K[i]["gagasan"][G[K[i]["bab"]].index(q)] == "1"
modus = lambda x: Counter(x).most_common(1)[0]
asli = defaultdict(list)
for r in R:
    if r["kondisi"] == "asli": asli[r["id"]].append(r["hasil"])
def ci(per_item, B=2000):
    "Bootstrap 95% dengan jawaban (bukan panggilan) sebagai unit; per_item: {id: [0/1,...]}"
    rr = random.Random(1); v = [(sum(x), len(x)) for x in per_item.values() if x]
    s = sorted(sum(a for a, _ in c) / sum(n for _, n in c) for c in (rr.choices(v, k=len(v)) for _ in range(B)))
    p = sum(a for a, _ in v) / sum(n for _, n in v)
    return f"{p*100:.1f}% [{s[int(.025*B)]*100:.1f}–{s[int(.975*B)]*100:.1f}], n={sum(n for _, n in v)}"
print("panggilan:", len(semua), "| sukses:", len(R), "| kode:", dict(Counter(str(r["kode"]) for r in semua)), "| model:", dict(Counter(r["model"] for r in R)), "| hari:", dict(Counter(r["hari"] for r in R)))
t = sorted(r["detik"] for r in R); print(f"detik: median {st.median(t):.2f}, p95 {t[int(.95*len(t))]:.2f}, maks {t[-1]:.2f}")
print("ulang per jawaban:", Counter(len(v) for v in asli.values()))

print("\n1. PENGULANGAN (keputusan identik di semua ulangan)")
stabil = {}
for i, h in asli.items():
    for q in kat(i): stabil[i, q] = len({x[q]["value"] for x in h}) == 1
for nama, f in [("semua", lambda q: 1), ("gagasan", lambda q: q != "miskonsepsi"), ("miskonsepsi", lambda q: q == "miskonsepsi")]:
    print(f"  {nama:12}", ci({i: [stabil[i, q] for q in kat(i) if f(q)] for i in asli}))
print("  berubah:", [(i, q, dict(Counter(str(x[q]['value']) for x in asli[i]))) for (i, q), s in stabil.items() if not s])
sd = [st.pstdev(x["mutu"]["value"] for x in h) for h in asli.values()]
print(f"  skor mutu (0-3): SD rata-rata {st.mean(sd):.3f}, maks {max(sd):.3f}")

print("\n2. KETAHANAN (sama dengan modus jawaban asli)")
beda = []
for kond in ("parafrasa", "typo", "gaul"):
    P = {}
    for r in R:
        i = r["id"]
        if r["kondisi"] != kond or r["teks"].lower() == K[i]["asli"].lower(): continue
        P[i] = []
        for q in kat(i):
            m = modus([x[q]["value"] for x in asli[i]])[0]; s = r["hasil"][q]["value"] == m; P[i].append(s)
            if not s: beda.append((kond, i, q, m, r["hasil"][q]["value"], acuan(i, q)))
    dm = [abs(r["hasil"]["mutu"]["value"] - st.mean(x["mutu"]["value"] for x in asli[r["id"]])) for r in R if r["kondisi"] == kond and r["id"] in P]
    print(f"  {kond:10} {ci(P)} | selisih mutu rata-rata {st.mean(dm):.2f}")
for x in beda: print("   ", *x)

print("\n3. KESESUAIAN DENGAN LABEL RANCANGAN (bukan penilai manusia independen)")
M = {(i, q): modus([x[q]["value"] for x in asli[i]])[0] for i in asli for q in kat(i)}
for b in G:
    for q in G[b] + ["miskonsepsi"]:
        p = [(acuan(i, q), M[i, q]) for i in asli if K[i]["bab"] == b]
        fp = sum(1 for a, m in p if q != "miskonsepsi" and m and not a); fn = sum(1 for a, m in p if q != "miskonsepsi" and a and not m)
        print(f"  {b:10} {q:12} sesuai {sum(a == m for a, m in p)}/{len(p)} kappa {kappa(p):.2f}" + (f" | salah-ya {fp}, salah-tidak {fn}" if q != "miskonsepsi" else ""))
print("  gagasan gabungan    ", ci({i: [M[i, q] == acuan(i, q) for q in kat(i)[:-1]] for i in asli}), "kappa %.2f" % kappa([(acuan(i, q), M[i, q]) for i in asli for q in kat(i)[:-1]]))
print("  miskonsepsi gabungan", ci({i: [M[i, "miskonsepsi"] == acuan(i, "miskonsepsi")] for i in asli}), "kappa %.2f" % kappa([(acuan(i, "miskonsepsi"), M[i, "miskonsepsi"]) for i in asli]))

print("\n4. NEEDS_REVIEW (modus tanda, jawaban asli)")
tb = Counter()
for (i, q), m in M.items():
    rev = st.mean(x[q]["needs_review"] for x in asli[i]) >= .5
    tb[("gagasan" if q != "miskonsepsi" else q), rev, m == acuan(i, q)] += 1
    if m != acuan(i, q): print("  beda:", i, q, "| acuan", acuan(i, q), "| JEV", m, "| yakin %.0f" % st.mean(x[q]["confidence"] for x in asli[i]), "| review", rev, "|", K[i]["asli"][:75])
for j in ("gagasan", "miskonsepsi"):
    for rev in (False, True):
        a, b = tb[j, rev, True], tb[j, rev, False]; print(f"  {j:12} review={rev!s:5} sesuai {a}/{a+b}")
print("  butir berubah yang bertanda review minimal sekali:", sum(any(x[q]["needs_review"] for x in asli[i]) for (i, q), s in stabil.items() if not s), "/", sum(not s for s in stabil.values()))
print("\n5. MUTU rata-rata menurut jumlah gagasan rancangan (miskonsepsi=tidak_ada):")
for n in range(4):
    v = [st.mean(x["mutu"]["value"] for x in asli[i]) for i in asli if K[i]["miskonsepsi"] == "tidak_ada" and K[i]["gagasan"].count("1") == n]
    print(f"  {n} gagasan: {st.mean(v):.2f} (n={len(v)})")
