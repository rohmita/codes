import os, shutil, textwrap

RW='Read, Write, Edit, Bash, Glob, Grep, Skill'
RO='Read, Glob, Grep, Skill'
P={'caption':'caption-img:caption-img','dok':'business-docs-studio:business-docs-studio','modul':'web-modul:web-modul',
 'ggb':'geogebra-applet:geogebra-applet','ggbimg':'geogebra-img:geogebra-img','latex':'latex-img:latex-img','sim':'simulasi-sains:simulasi-sains',
 'sd':'web-app-sd:web-app-sd','kursus':'web-learning-app:web-learning-app','slide':'slide-style-studio:slide-style-studio',
 'video':'explainer-education:explainer-education','svg':'svg-maker:svg-maker','buletin':'magazine-newsletter-studio:magazine-newsletter-studio',
 'a11y':'design:accessibility-review','xlsx':'anthropic-skills:xlsx','docx':'anthropic-skills:docx'}
REPO='../.claude/skills/'
BASH={'pemeriksa-angka','penguji-murid','auditor-pesan','penguji-akses','auditor-materi'}

def A(name,task,skills,body,ro=False,model='sonnet'):
    return dict(name=name,task=task,skills=skills.split(),body=body,ro=ro,model=model)
def I(key,title,sub,problem,flow,team,prompt,gate,out):
    return dict(key=key,title=title,sub=sub,problem=problem,flow=flow,team=team,prompt=prompt,gate=gate,out=out)

def build(folder,cfg,intro,ideas,outro):
    shutil.rmtree(folder,ignore_errors=True)
    os.makedirs(folder+'/chapters/figures'); 
    open(folder+'/book.yaml','w').write(cfg)
    open(folder+'/chapters/00.md','w').write(intro)
    for n,d in enumerate(ideas,1):
        os.makedirs(f'{folder}/contoh-agents/{d["key"]}',exist_ok=True)
        rows=[];files=[]
        for a in d['team']:
            repo=[s for s in a['skills'] if s not in P]; plug=[P[s] for s in a['skills'] if s in P]
            for s in repo: assert os.path.isdir(REPO+s),s
            f=f'---\nname: {a["name"]}\ndescription: {a["task"]}\ntools: {(RO+", Bash" if a["name"] in BASH else RO) if a["ro"] else RW}\nmodel: {a["model"]}\n'
            if repo: f+='skills:\n'+''.join(f'  - {s}\n' for s in repo)
            body=textwrap.fill(a['body'],88)
            if plug: body+='\nGunakan skill '+', '.join(plug)+'.'
            if a['ro']: body+='\nJangan mengubah berkas. Laporkan temuan ke sesi utama.'
            f+='---\n'+body+'\n'
            open(f'{folder}/contoh-agents/{d["key"]}/{a["name"]}.md','w').write(f)
            files.append(f)
            rows.append(f'| `{a["name"]}` | {a["task"]} | {", ".join(f"`{s}`" for s in repo+plug) or "-"} |')
        fl=d['flow'].split('|')
        open(f'{folder}/chapters/figures/{d["key"]}.html','w').write('<div class="dk"><div class="dk-flow">'+''.join(
          f'<div class="dk-step{" hi" if i==len(fl)-1 else ""}"><div class="dk-n">{i+1}</div><div class="dk-title">{x}</div></div>' for i,x in enumerate(fl))+'</div></div>')
        t=d['title']
        s=f'@part {n} | {t} | {d["sub"]} | {t}\n\n:::goals\n- Menghasilkan {d["out"] if d["out"][1].isupper() else d["out"][0].lower()+d["out"][1:]}\n:::\n\n'
        s+=f'## Masalah\n\n{d["problem"]}\n\n@figure figures/{d["key"]}.html | Alur kerja\n\n## Tim\n\n{{.key widths=24,44,32}}\n| Agen | Tugas | Skill |\n|---|---|---|\n'+'\n'.join(rows)+'\n\n'
        s+=f'## Contoh berkas agen\n\n```markdown {d["team"][0]["name"]}.md\n{files[0]}```\n\n'
        s+=f'@pagebreak\n\n## Perintah orkestrasi\n\n```text Ketik ke sesi utama\n{textwrap.dedent(d["prompt"]).strip()}\n```\n\n:::check Gerbang mutu\n{d["gate"]}\n:::\n\nSemua berkas agen ada di `contoh-agents/{d["key"]}/`.\n'
        open(f'{folder}/chapters/{n:02d}.md','w').write(s)
    open(folder+'/chapters/99.md','w').write(outro)

def cfg(title,lines,sub,theme,footer,name,motif):
    return f'''title: {title}
subtitle: {sub}
kicker: Katalog Ide
edition: Edisi Desember 2026
author: Disusun untuk repo rohmita/codes
lang: id
theme: {theme}
page_size: A4
part_label: Ide
footer_text: {footer}
toc: true
cover:
  motif: {motif}
  title_lines: {lines}
  chips: [10 Ide, Berkas Agen, Siap Salin]
chapters:
  - chapters/*.md
output:
  name: {name}
  formats: [pdf]
'''

def intro(audience,table,pick,safety):
    return f'''# Cara Memakai Katalog Ini {{kicker="BAGIAN AWAL"}}

Katalog ini berisi sepuluh tim agen untuk {audience}. Tiap ide memuat masalah, alur, pembagian tugas, contoh berkas agen, perintah siap salin, dan gerbang mutu.

## Tiga langkah

{{.steps}}
1. Salin isi `contoh-agents/NAMA-IDE/` ke `.claude/agents/`.
2. Siapkan data di folder `data/`, lalu ketik perintah orkestrasi.
3. Periksa hasil di folder `kerja/` sebelum dipakai.

## Daftar ide

{{.key widths=8,38,54}}
| No | Ide | Hasil |
|---|---|---|
{table}

:::tip Mulai dari sini
{pick}
:::

:::warning Jaga data dan keputusan
{safety}
:::
'''
def table(ideas): return '\n'.join(f'| {i} | {d["title"]} | {d["out"]} |' for i,d in enumerate(ideas,1))
OUT='''# Sebelum Dipakai {kicker="PENUTUP"}

{.checklist widths=10,70,20}
| No | Periksa | Selesai |
|---|---|---|
| 1 | Data pribadi sudah dihapus atau disamarkan | ☐ |
| 2 | Angka, fakta, dan kunci jawaban sudah dicek manusia | ☐ |
| 3 | Skill dari plugin aktif di sesi yang dipakai | ☐ |
| 4 | Dicoba dulu pada contoh kecil | ☐ |
| 5 | Tidak ada pesan atau unggahan yang terkirim tanpa persetujuan | ☐ |

:::note Catatan
Agen dan perintah di katalog ini belum dijalankan dari awal sampai akhir. Skill dengan awalan titik dua berasal dari plugin akun, sehingga bisa tidak tersedia di akun atau sesi lain.
:::
'''
exec(open('data.py').read())
