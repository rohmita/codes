#!/usr/bin/env python3
"""inline_iframes.py - jadikan laman modul SATU berkas HTML mandiri.

Setiap <iframe src="path/lokal.html"> diganti <iframe srcdoc="...isi berkas...">,
sehingga laman tetap jalan walau dibuka langsung dari disk (file://), dari dalam zip,
disalin sendirian, atau ditempel ke LMS. URL http(s) dibiarkan.

Pakai: python3 inline_iframes.py template.html -o index.html
"""
import argparse
import html
import os
import re
import sys

IFRAME_SRC = re.compile(r'(<iframe\b[^>]*?)\ssrc="([^"]+)"', re.I)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("page")
    ap.add_argument("-o", "--out", required=True)
    a = ap.parse_args()
    base = os.path.dirname(os.path.abspath(a.page))
    text = open(a.page, encoding="utf-8").read()
    done, skipped = [], []

    def repl(m):
        src = html.unescape(m.group(2))
        if re.match(r"^[a-z]+:", src, re.I):
            skipped.append(src)
            return m.group(0)
        path = os.path.normpath(os.path.join(base, src.split("?")[0].split("#")[0]))
        if not os.path.isfile(path):
            sys.exit(f"berkas iframe tidak ditemukan: {src}")
        inner = open(path, encoding="utf-8").read()
        done.append(src)
        return f'{m.group(1)} srcdoc="{html.escape(inner, quote=True)}"'

    out = IFRAME_SRC.sub(repl, text)
    with open(a.out, "w", encoding="utf-8") as fh:
        fh.write(out)
    print({"out": os.path.abspath(a.out), "inlined": done, "skipped": skipped, "bytes": len(out.encode())})


if __name__ == "__main__":
    main()
