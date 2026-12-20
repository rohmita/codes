#!/usr/bin/env python3
"""Menggabungkan beberapa naskah jilid menjadi satu buku DOCX/PDF.

Memakai fungsi tata letak dari build_buku.py (skill fiksi-distopia), lalu
menambahkan halaman pembatas BAGIAN per jilid, daftar kisah berkelompok, dan
frasa penutup kisah sesuai jilid asalnya.

Pemakaian:
    python3 gabung_buku.py --skrip /path/build_buku.py --out "Judul" --pdf naskah/*.md
"""
import argparse, importlib.util, os, re, shutil, subprocess

ap = argparse.ArgumentParser()
ap.add_argument('naskah', nargs='+')
ap.add_argument('--skrip', required=True, help='path build_buku.py')
ap.add_argument('--out', required=True)
ap.add_argument('--judul', default='Sinyal Rumah')
ap.add_argument('--subjudul', default='Antologi Distopia Domestik · 25 Kisah dalam 5 Bagian')
ap.add_argument('--penulis', default='Seri Sinyal Rumah')
ap.add_argument('--pdf', action='store_true')
a = ap.parse_args()

spec = importlib.util.spec_from_file_location('bb', a.skrip)
bb = importlib.util.module_from_spec(spec); spec.loader.exec_module(bb)
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.text import WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt

parts = []
for path in a.naskah:
    meta, stories = bb.parse(path)
    sub = meta.get('subjudul', '')
    m = re.search(r'Jilid\s*\d+\s*:\s*(.+)$', sub)
    parts.append(dict(meta=meta, stories=stories,
                      kategori=(m.group(1) if m else sub).strip(),
                      judul=meta.get('buku', ''),
                      penutup=meta.get('penutup', 'BEL PULANG')))
total = sum(len(p['stories']) for p in parts)

doc = Document()
n = doc.styles['Normal']; n.font.name = bb.SERIF; n.font.size = Pt(bb.UK_ISI)
n.paragraph_format.space_after = Pt(0)
lang = OxmlElement('w:lang'); lang.set(qn('w:val'), 'id-ID')
n.element.get_or_add_rPr().append(lang)

# --- sampul
bb.setup_section(doc.sections[0], numbered=False)
p = doc.add_paragraph(); bb.fmt(p, before=150, after=6)
bb.set_font(p.add_run('■'), bb.SANS, 10, color=bb.MERAH)
p = doc.add_paragraph(); bb.fmt(p, after=10, line=0.95)
bb.set_font(p.add_run(a.judul.upper()), bb.SANS, 34, bold=True, color=bb.TINTA)
p = doc.add_paragraph(); bb.fmt(p, after=4)
bb.set_font(p.add_run(a.subjudul.upper()), bb.SANS, 8, bold=True, color=bb.TEAL, spacing=3)
p = doc.add_paragraph(); bb.fmt(p, before=40)
bb.set_font(p.add_run(a.penulis), bb.SERIF, 11, italic=True, color="555555")

# --- daftar kisah berkelompok (tanpa logline agar muat ringkas)
p = doc.add_paragraph(); p.add_run().add_break(WD_BREAK.PAGE)
p = doc.add_paragraph(); bb.fmt(p, before=20, after=14)
bb.set_font(p.add_run('DAFTAR KISAH'), bb.SANS, 8, bold=True, color=bb.MERAH, spacing=4)
no = 1
for i, part in enumerate(parts, 1):
    p = doc.add_paragraph(); bb.fmt(p, before=12, after=4, keep_next=True)
    bb.set_font(p.add_run(f'BAGIAN {i} · {part["kategori"].upper()}'), bb.SANS, 7.5, bold=True,
                color=bb.TEAL, spacing=2.5)
    bb.set_font(p.add_run(f'   {part["judul"]}'), bb.SERIF, 9, italic=True, color="666666")
    for st in part['stories']:
        p = doc.add_paragraph(); bb.fmt(p, before=2, after=2, left=0.4)
        bb.set_font(p.add_run(f'{no:02d}   '), bb.SANS, 9.5, bold=True, color=bb.MERAH)
        bb.set_font(p.add_run(st['title'].upper()), bb.SANS, 9.5, bold=True, color=bb.TINTA)
        no += 1

# --- isi
no = 1
for i, part in enumerate(parts, 1):
    sec = doc.add_section(WD_SECTION.NEW_PAGE)
    bb.setup_section(sec, numbered=False)
    p = doc.add_paragraph(); bb.fmt(p, before=170, after=8)
    bb.set_font(p.add_run(f'BAGIAN {i}'), bb.SANS, 8, bold=True, color=bb.MERAH, spacing=4)
    p = doc.add_paragraph(); bb.fmt(p, after=8, line=0.95)
    bb.set_font(p.add_run(part['kategori'].upper()), bb.SANS, 26, bold=True, color=bb.TINTA)
    p = doc.add_paragraph(); bb.fmt(p, after=4)
    bb.set_font(p.add_run(part['judul']), bb.SERIF, 13, italic=True, color="555555")
    p = doc.add_paragraph(); bb.fmt(p, before=18)
    bb.set_font(p.add_run(f'KISAH {no:02d}–{no + len(part["stories"]) - 1:02d}'), bb.SANS, 7,
                bold=True, color=bb.TEAL, spacing=3)
    for st in part['stories']:
        sec = doc.add_section(WD_SECTION.NEW_PAGE)
        bb.setup_section(sec, header_left=a.judul, header_right=f"{no:02d}  ·  {st['title']}")
        bb.opener(doc, no, str(total), st)
        prev = 'h'
        for kind, val in st['body']:
            if kind == 'h': bb.heading(doc, val)
            elif kind == 'p': bb.body_para(doc, val, indent=(prev == 'p'))
            elif kind == 'layar': bb.layar(doc, val)
            elif kind == 'catatan': bb.catatan(doc, val)
            elif kind == 'center': bb.center_line(doc, val)
            elif kind == 'break': bb.scene_break(doc)
            else: bb.sistem(doc, val)
            prev = kind
        doc.paragraphs[-1].paragraph_format.keep_with_next = True
        bb.ending(doc, part['penutup'])
        no += 1

out = a.out + '.docx'
doc.save(out); print('DOCX:', out)
if a.pdf:
    so = shutil.which('soffice') or shutil.which('libreoffice')
    subprocess.run([so, '--headless', '--convert-to', 'pdf', '--outdir',
                    os.path.dirname(os.path.abspath(out)), out],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print('PDF :', a.out + '.pdf')
