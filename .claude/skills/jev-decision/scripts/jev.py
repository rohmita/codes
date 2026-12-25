#!/usr/bin/env python3
"""Pemanggil gerbang JEV. Hanya memakai pustaka bawaan Python 3.8+.

Contoh:
  jev.py --state "Pesanan saya belum datang" \
         --choice jenis "Apa jenis pesan ini?" "pesan=Memesan" "komplain=Keluhan" "lain=Lainnya" \
         --yesno mendesak "Apakah harus ditangani sekarang?" \
         --score emosi "Suasana hati pengirim?" Marah Kecewa Netral Senang
"""
import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request

DEFAULT_URL = "https://taraka.id/api/jev.php"
PRESETS = ["moderation", "support", "game_npc"]
MAX_QUESTIONS = 16
MAX_STATE = 8000


class JevError(Exception):
    pass


def mask(text):
    """Samarkan email dan deretan angka panjang (telepon, rekening, NIK)."""
    text = re.sub(r"[\w.+-]+@[\w-]+\.[\w.]+", "[email]", text)
    return re.sub(r"\+?\d(?:[ -]?\d){7,}", "[nomor]", text)


def mask_value(value):
    if isinstance(value, str):
        return mask(value)
    if isinstance(value, dict):
        return {k: mask_value(v) for k, v in value.items()}
    if isinstance(value, list):
        return [mask_value(v) for v in value]
    return value


def build_questions(args):
    questions = {}

    def add(key, spec):
        if key in questions:
            raise JevError(f'nama pertanyaan "{key}" dipakai dua kali')
        questions[key] = spec

    if args.questions:
        raw = args.questions
        if raw.startswith("@"):
            with open(raw[1:], encoding="utf-8") as fh:
                raw = fh.read()
        loaded = json.loads(raw)
        if not isinstance(loaded, dict):
            raise JevError("--questions harus berupa objek JSON: {nama: {type, instructions, criteria}}")
        for key, spec in loaded.items():
            add(key, spec)

    for key, instructions, *options in args.choice or []:
        criteria = {}
        for option in options:
            code, _, description = option.partition("=")
            criteria[code.strip()] = description.strip() or code.strip()
        if len(criteria) < 2:
            raise JevError(f'--choice "{key}" butuh minimal 2 pilihan')
        add(key, {"type": "choice", "instructions": instructions, "criteria": criteria})

    for key, instructions, *rest in args.yesno or []:
        if len(rest) not in (0, 2):
            raise JevError(f'--yesno "{key}": isi NAMA "PERTANYAAN" atau NAMA "PERTANYAAN" "arti ya" "arti tidak"')
        yes, no = rest or ("Yes", "No")
        add(key, {"type": "noul", "instructions": instructions, "criteria": {"true": yes, "false": no}})

    for key, instructions, *levels in args.score or []:
        if len(levels) < 2:
            raise JevError(f'--score "{key}" butuh minimal 2 tingkat, urut dari terendah')
        add(key, {"type": "score", "instructions": instructions, "criteria": levels})

    if questions and args.preset:
        raise JevError("pakai --preset ATAU pertanyaan sendiri, tidak keduanya")
    if not questions and not args.preset:
        raise JevError("tidak ada pertanyaan: pakai --preset, --choice, --yesno, --score, atau --questions")
    if len(questions) > MAX_QUESTIONS:
        raise JevError(f"maksimal {MAX_QUESTIONS} pertanyaan per panggilan")
    return questions


def call(url, payload, timeout, retries=2):
    headers = {"Content-Type": "application/json", "User-Agent": "jev-decision-skill/1.0"}
    token = os.environ.get("JEV_API_TOKEN")
    if token:
        headers["X-API-Key"] = token
    request = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), headers=headers, method="POST")

    for attempt in range(retries + 1):
        try:
            with urllib.request.urlopen(request, timeout=timeout) as response:
                body = json.load(response)
            break
        except urllib.error.HTTPError as error:
            text = error.read().decode("utf-8", "replace")
            if error.code == 429 and attempt < retries:
                wait = int(error.headers.get("Retry-After") or 60)
                print(f"batas permintaan tercapai, menunggu {wait} detik", file=sys.stderr)
                time.sleep(wait)
                continue
            if error.code == 502 and attempt < retries:
                time.sleep(2)
                continue
            try:
                info = json.loads(text)
                raise JevError(f"HTTP {error.code} {info.get('code', '')}: {info.get('error', '')}")
            except ValueError:
                raise JevError(f"HTTP {error.code}: {text[:200]}")
        except (urllib.error.URLError, TimeoutError, OSError) as error:
            if attempt < retries:
                time.sleep(2)
                continue
            host = url.split("/")[2] if "//" in url else url
            raise JevError(f"tidak bisa menghubungi {host}: {error}. Bila jaringan dibatasi, izinkan domain itu.")
        except ValueError:
            raise JevError("balasan server bukan JSON")

    if not body.get("ok") or not body.get("results"):
        raise JevError(body.get("error") or "balasan tidak berisi jawaban")
    return body


def simplify(body):
    out = {}
    for key, result in body["results"].items():
        entry = {
            "value": result.get("value"),
            "label": result.get("label"),
            "confidence": result.get("confidence"),
            "needs_review": result.get("needs_review"),
        }
        probabilities = result.get("probabilities")
        # Peluang hanya ditampilkan saat ragu, agar terlihat pilihan pesaingnya.
        if result.get("needs_review") and probabilities:
            entry["probabilities"] = probabilities
        out[key] = entry
    return out


def ask(args, state, questions):
    if not args.no_mask:
        state = mask_value(state)
    size = len(state if isinstance(state, str) else json.dumps(state, ensure_ascii=False))
    if size > MAX_STATE:
        raise JevError(f"state {size} karakter, maksimal {MAX_STATE}. Ringkas atau pecah.")
    payload = {"state": state}
    if args.preset:
        payload["preset"] = args.preset
    else:
        payload["questions"] = questions
    body = call(args.url, payload, args.timeout)
    if args.full:
        return body
    cost = ((body.get("data") or {}).get("usage") or {}).get("cost")
    return {"results": simplify(body), "latency_ms": body.get("latency_ms"), "cost_usd": cost}


def parse_state(text, as_json):
    if not as_json:
        return text
    value = json.loads(text)
    if not isinstance(value, (dict, list)):
        raise JevError("--json-state butuh objek atau larik JSON")
    return value


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--state", help='teks yang dinilai; "-" untuk membaca stdin')
    source.add_argument("--state-file", help="baca state dari berkas")
    source.add_argument("--batch", help="berkas berisi satu state per baris; keluaran JSONL")
    parser.add_argument("--json-state", action="store_true", help="state adalah objek JSON (data game atau aplikasi)")
    parser.add_argument("--preset", choices=PRESETS)
    parser.add_argument("--choice", nargs="+", action="append", metavar="ARG", help='NAMA "PERTANYAAN" kode=arti kode=arti ...')
    parser.add_argument("--yesno", nargs="+", action="append", metavar="ARG", help='NAMA "PERTANYAAN" ["arti ya" "arti tidak"]')
    parser.add_argument("--score", nargs="+", action="append", metavar="ARG", help='NAMA "PERTANYAAN" terendah ... tertinggi')
    parser.add_argument("--questions", help="objek JSON pertanyaan, atau @berkas.json")
    parser.add_argument("--no-mask", action="store_true", help="kirim email dan angka panjang apa adanya")
    parser.add_argument("--full", action="store_true", help="tampilkan balasan lengkap dari server")
    parser.add_argument("--url", default=os.environ.get("JEV_API_URL", DEFAULT_URL))
    parser.add_argument("--timeout", type=float, default=30)
    args = parser.parse_args()

    for values in (args.choice or []) + (args.yesno or []) + (args.score or []):
        if len(values) < 2:
            parser.error("tiap pertanyaan butuh NAMA dan PERTANYAAN")

    try:
        questions = build_questions(args)
        if args.batch:
            with open(args.batch, encoding="utf-8") as fh:
                lines = [line.strip() for line in fh if line.strip()]
            failed = 0
            for number, line in enumerate(lines, 1):
                try:
                    result = ask(args, parse_state(line, args.json_state), questions)
                except (JevError, ValueError) as error:
                    failed += 1
                    result = {"error": str(error)}
                print(json.dumps({"n": number, "state": line, **result}, ensure_ascii=False), flush=True)
                if len(lines) > 55 and number < len(lines):
                    time.sleep(1.05)  # di bawah batas 60 permintaan per menit
            if failed:
                print(f"{failed} dari {len(lines)} baris gagal", file=sys.stderr)
                return 1
            return 0

        if args.state_file:
            with open(args.state_file, encoding="utf-8") as fh:
                text = fh.read().strip()
        else:
            text = sys.stdin.read().strip() if args.state == "-" else args.state
        if not text:
            raise JevError("state kosong")
        print(json.dumps(ask(args, parse_state(text, args.json_state), questions), ensure_ascii=False, indent=2))
        return 0
    except (JevError, ValueError, OSError) as error:
        print(f"jev: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
