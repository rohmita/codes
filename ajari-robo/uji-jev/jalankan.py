"""Jalankan uji JEV. Bisa dilanjutkan: panggilan yang sudah sukses dilewati.
python3 jalankan.py --hari 1 --ulang 5 [--batas N] [--paralel 4]"""
import argparse, json, random, re, threading, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import rubrik
URL = "https://taraka.id/api/jev.php"
D = Path(__file__).parent; HASIL = D / "hasil_mentah.jsonl"
GAUL = {"tidak":"gak","karena":"soalnya","hanya":"cuma","saja":"aja","sudah":"udah","seperti":"kayak","supaya":"biar","sangat":"banget","saya":"aku","tapi":"tp","yang":"yg","dengan":"sama","dari":"dr","jadi":"jd","harus":"kudu","benar":"bener","membuat":"bikin","dia":"dia tuh","kalau":"klo","banyak":"byk"}

def korpus():
    for b in (D / "korpus.txt").read_text().splitlines():
        if b and b[0] != "#":
            i, bab, g, m, asli, par = b.split("|")
            yield dict(id=i, bab=bab, gagasan=g, miskonsepsi=m, asli=asli, parafrasa=par)

def gaul(t):
    return re.sub(r"\w+", lambda m: GAUL.get(m[0].lower(), m[0].lower()), t).rstrip(".")

def typo(t, kunci):
    r = random.Random(kunci); kata = t.split()
    calon = [i for i, k in enumerate(kata) if len(k.strip(".,")) >= 5]
    for i in r.sample(calon, min(len(calon), max(1, len(kata) // 6))):
        j = r.randrange(1, len(kata[i].strip(".,")) - 2); k = kata[i]
        kata[i] = k[:j] + k[j + 1] + k[j] + k[j + 2:]
    return " ".join(kata)

kunci = threading.Lock(); jeda_sampai = [0.0]
def panggil(tugas):
    it, kond, u, hari, teks = tugas; body = json.dumps(rubrik.permintaan(it["bab"], teks)).encode()
    for coba in range(1, 5):
        time.sleep(max(0, jeda_sampai[0] - time.time())); t = time.time(); d = None
        try:
            with urllib.request.urlopen(urllib.request.Request(URL, body, {"Content-Type": "application/json", "User-Agent": "uji-jev/1"}), timeout=40) as f:
                kode, d = f.status, json.load(f)
        except urllib.error.HTTPError as e: kode = e.code; e.read()
        except Exception as e: kode = type(e).__name__
        if kode == 429: jeda_sampai[0] = time.time() + 60
        rec = dict(id=it["id"], kondisi=kond, ulang=u, hari=hari, rubrik=rubrik.VERSI, coba=coba, kode=kode, ok=bool(d and d.get("ok")), detik=round(time.time() - t, 2), waktu=time.strftime("%FT%TZ", time.gmtime()), teks=teks)
        if rec["ok"]: rec.update(model=d.get("model"), hasil={k: {x: v.get(x) for x in ("value", "confidence", "needs_review", "probabilities")} for k, v in d["results"].items()})
        with kunci, HASIL.open("a") as f: f.write(json.dumps(rec, ensure_ascii=False) + "\n")
        if rec["ok"]: return True
        if kode != 429: time.sleep(2)
    return False

if __name__ == "__main__":
    a = argparse.ArgumentParser(); a.add_argument("--hari", type=int, default=1); a.add_argument("--ulang", type=int, default=5)
    a.add_argument("--batas", type=int); a.add_argument("--paralel", type=int, default=4); a = a.parse_args()
    sudah = set()
    if HASIL.exists():
        for l in HASIL.open():
            r = json.loads(l)
            if r["ok"] and r["rubrik"] == rubrik.VERSI: sudah.add((r["id"], r["kondisi"], r["ulang"], r["hari"]))
    K = list(korpus()); T = []
    for u in range(a.ulang): T += [(k, "asli", u, a.hari, k["asli"]) for k in K]
    if a.hari == 1:
        for k in K: T += [(k, "parafrasa", 0, 1, k["parafrasa"]), (k, "typo", 0, 1, typo(k["asli"], k["id"])), (k, "gaul", 0, 1, gaul(k["asli"]))]
    random.Random(7).shuffle(T)
    T = [t for t in T if (t[0]["id"], t[1], t[2], t[3]) not in sudah][:a.batas]
    t0 = time.time()
    with ThreadPoolExecutor(a.paralel) as ex: ok = sum(ex.map(panggil, T))
    print(f"{ok}/{len(T)} sukses dalam {time.time()-t0:.0f} dtk")
