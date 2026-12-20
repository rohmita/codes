#!/usr/bin/env python3
"""ggbapplet.py - membuat applet GeoGebra interaktif sebagai halaman HTML mandiri
yang siap di-embed lewat <iframe> ke modul/LMS/web.

Hanya pustaka standar Python. Tidak ada permintaan jaringan saat membuat berkas;
yang memuat GeoGebra adalah browser pembaca (dari geogebra.org atau bundle lokal).

Contoh:
  python3 ggbapplet.py --cmd 'f(x)=a*x^2; a=Slider(-3,3,0.1)' --window -5 5 -2 8 -o parabola
  python3 ggbapplet.py --spec applet.json -o keluaran/
  python3 ggbapplet.py --material-id RHYH3UQ8 --sidebar -o materi   # file/aktivitas geogebra.org
"""
import argparse
import base64
import html
import json
import os
import re
import sys

APPS = ["classic", "graphing", "geometry", "3d", "suite", "scientific", "evaluator", "notes"]

# Nilai bawaan: HANYA layar utama (Graphics View), tanpa sidebar/toolbar/menu/keyboard.
DEFAULTS = {
    "title": "Applet GeoGebra",
    "app": "classic",          # classic paling bisa diatur tata letaknya lewat perspective
    "view": "2d",              # 2d | 3d
    "commands": [],
    "window": None,            # [xmin,xmax,ymin,ymax] atau 6 angka untuk 3d
    "window_mode": "fit",      # fit = area pasti terlihat, skala x=y; exact = batas persis (boleh tak 1:1)
    "width": 800,
    "height": 600,
    "responsive": True,        # isi penuh iframe/jendela, ikut berubah ukuran
    "language": "id",
    # pilihan tampilan (semua mati = hanya layar utama)
    "sidebar": False,          # Algebra View di samping
    "input": False,            # baris input aljabar
    "keyboard": False,         # papan ketik virtual matematika
    "toolbar": False,          # toolbar alat konstruksi
    "custom_toolbar": None,    # mis. "0 | 1 501 | 15 | 10"
    "menu": False,             # menu bar (file, dsb.)
    "stylebar": False,
    "zoom_buttons": False,
    "fullscreen_button": False,
    "reset_button": False,
    "undo_redo": True,         # hanya berlaku bila toolbar tampil
    "table": False,            # tabel nilai (app graphing)
    "perspective": None,       # timpa perspektif manual, mis. "AG", "G/S", "AT"
    # interaksi
    "pan_zoom": True,          # geser/zoom kanvas dengan seret + roda
    "right_click": False,      # menu klik kanan & dialog properti
    "label_drag": False,
    "grid": None,              # True/False, None = bawaan app
    "axes": None,
    "axis_labels": None,       # ["x","y"]
    "capture": 3,              # ambang sentuh pilih objek (3-5)
    "border_color": "#ffffff",
    "border_radius": 0,
    "bg": "#ffffff",           # latar halaman
    "rounding": None,          # mis. "2" atau "4s"
    "scale": None,             # skala UI GeoGebra (mis. 1.2)
    # sumber konstruksi alternatif
    "material_id": None,
    "filename": None,          # URL / path .ggb (relatif terhadap index.html)
    "ggb_base64": None,        # isi .ggb base64 (atau --ggb file.ggb)
    # gaya objek
    "colors": {},              # {"f": "#1565c0"}
    "hide": [],                # sembunyikan objek bantu
    "fix": [],                 # kunci objek (tidak bisa digeser)
    "line_thickness": {},      # {"f": 7}
    # lanjutan
    "on_load_js": "",          # JS tambahan; variabel `api` tersedia
    "bridge": True,            # API postMessage untuk halaman induk
    "allowed_origins": ["*"],
    "watch": [],               # objek yang perubahannya dikirim ke induk
    "codebase": None,          # mis. "GeoGebra/HTML5/5.0/web3d/" (bundle offline)
    "deploy_js": "https://www.geogebra.org/apps/deployggb.js",
    "play_button": False,      # tampilkan pratinjau + tombol play (hemat muat)
    "aspect": None,            # rasio pembungkus iframe, mis. "4/3"; None = dari width/height
    "embed_src": None,         # URL tempat index.html akan di-host (untuk snippet)
}

HEX = re.compile(r"^#?([0-9a-fA-F]{6})$")
NAMED = {
    "merah": "#d32f2f", "red": "#d32f2f", "biru": "#1565c0", "blue": "#1565c0",
    "hijau": "#2e7d32", "green": "#2e7d32", "jingga": "#ef6c00", "oranye": "#ef6c00",
    "orange": "#ef6c00", "ungu": "#6a1b9a", "purple": "#6a1b9a", "hitam": "#000000",
    "black": "#000000", "abu": "#757575", "gray": "#757575", "grey": "#757575",
    "kuning": "#f9a825", "yellow": "#f9a825", "coklat": "#6d4c41", "brown": "#6d4c41",
    "merahmuda": "#d81b60", "pink": "#d81b60", "toska": "#00897b", "teal": "#00897b",
}


def to_rgb(c):
    c = NAMED.get(str(c).lower().replace(" ", ""), c)
    m = HEX.match(str(c))
    if not m:
        raise SystemExit(f"Warna tidak dikenal: {c!r} (pakai nama atau hex #rrggbb)")
    h = m.group(1)
    return [int(h[i:i + 2], 16) for i in (0, 2, 4)]


def split_commands(text):
    """Pisah perintah dengan baris baru atau ';' di luar tanda kutip/kurung."""
    out, buf, depth, quote = [], [], 0, False
    for ch in text:
        if ch == '"':
            quote = not quote
        elif not quote and ch in "([{":
            depth += 1
        elif not quote and ch in ")]}":
            depth -= 1
        if not quote and depth <= 0 and ch in ";\n":
            s = "".join(buf).strip()
            if s and not s.startswith("#"):
                out.append(s)
            buf = []
            continue
        buf.append(ch)
    s = "".join(buf).strip()
    if s and not s.startswith("#"):
        out.append(s)
    return out


def build_params(cfg):
    view3d = cfg["view"] == "3d" or cfg["app"] == "3d"
    main = "T" if view3d else "G"
    p = {
        "appName": cfg["app"],
        "width": cfg["width"],
        "height": cfg["height"],
        "showToolBar": bool(cfg["toolbar"]),
        "showMenuBar": bool(cfg["menu"]),
        "showAlgebraInput": bool(cfg["input"] or cfg["sidebar"] or cfg["keyboard"]),
        "showResetIcon": bool(cfg["reset_button"]),
        "showZoomButtons": bool(cfg["zoom_buttons"]),
        "showFullscreenButton": bool(cfg["fullscreen_button"]),
        "allowStyleBar": bool(cfg["stylebar"]),
        "enableRightClick": bool(cfg["right_click"]),
        "enableLabelDrags": bool(cfg["label_drag"]),
        "enableShiftDragZoom": bool(cfg["pan_zoom"]),
        "enableUndoRedo": bool(cfg["undo_redo"]),
        "enableFileFeatures": False,
        "showToolBarHelp": False,
        "showStartTooltip": False,
        "showSuggestionButtons": False,
        "errorDialogsActive": False,
        "showAnimationButton": True,
        "showKeyboardOnFocus": "auto" if cfg["keyboard"] else False,
        "preventFocus": True,
        "capturingThreshold": cfg["capture"],
        "borderColor": cfg["border_color"],
        "borderRadius": cfg["border_radius"],
        "language": cfg["language"],
        "useBrowserForJS": False,
        "playButton": bool(cfg["play_button"]),
        "id": "ggbApplet",
    }
    if cfg["responsive"]:
        # ukuran diatur sendiri lewat api.setSize(); jangan biarkan deployggb menskalakan
        p["disableAutoScale"] = True
    if cfg["custom_toolbar"]:
        p["customToolBar"] = cfg["custom_toolbar"]
        p["showToolBar"] = True
    if cfg["rounding"]:
        p["rounding"] = str(cfg["rounding"])
    if cfg["scale"]:
        p["scale"] = cfg["scale"]
    if cfg["input"] and not cfg["sidebar"]:
        p["algebraInputPosition"] = "bottom" if cfg["app"] == "classic" else "algebra"
    elif cfg["sidebar"]:
        p["algebraInputPosition"] = "algebra"

    src = cfg["material_id"] or cfg["filename"] or cfg["ggb_base64"]
    if cfg["material_id"]:
        p["material_id"] = cfg["material_id"]
    elif cfg["filename"]:
        p["filename"] = cfg["filename"]
    elif cfg["ggb_base64"]:
        p["ggbBase64"] = cfg["ggb_base64"]

    # Perspektif: hanya untuk konstruksi kosong (bukan file), sisanya diatur di onLoad.
    persp = cfg["perspective"] or (("A" + main) if cfg["sidebar"] else main)
    if not src:
        p["perspective"] = persp
    return p, persp, main


def build_onload(cfg, persp, main):
    js = []
    view3d = main == "T"
    has_file = bool(cfg["material_id"] or cfg["filename"] or cfg["ggb_base64"])
    js.append("api.setRepaintingActive(false);")
    if has_file or cfg["app"] != "classic":
        # file .ggb menyimpan tata letaknya sendiri; app modern punya sidebar bawaan
        js.append(f"try {{ api.setPerspective({json.dumps(persp)}); }} catch (e) {{}}")
        if cfg["app"] in ("graphing", "geometry", "3d", "suite"):
            js.append("try { api.setPerspective(%s); } catch (e) {}" %
                      json.dumps("+Tools" if cfg["toolbar"] else ("+Table" if cfg["table"] else "-Tools")))
            if not cfg["sidebar"] and not cfg["toolbar"] and not cfg["table"]:
                js.append("try { api.setPerspective(%s); } catch (e) {}" % json.dumps(main))
    elif cfg["table"]:
        js.append('try { api.setPerspective("+Table"); } catch (e) {}')
    cmds = cfg["commands"]
    if cmds:
        js.append("const CMDS = %s;" % json.dumps(cmds, ensure_ascii=False))
        # Perintah skrip (SetColor, ShowLabel, StartAnimation, ...) berhasil tetapi evalCommand
        # mengembalikan false; hanya perintah pembuat objek yang dilaporkan bila gagal.
        js.append("var SCRIPT = /^\\s*(Set|Show|Hide|Start|Stop|Zoom|Pan|Center|Delete|Rename|Execute|"
                  "UpdateConstruction|Repeat|Play|Run|Turtle|Read|Select|Fit|Pause|Copy|Parse|Slow)[A-Za-z]*\\s*\\(/;")
        js.append("CMDS.forEach(function (c) { if (!api.evalCommand(c) && !SCRIPT.test(c)) console.warn('[ggb] perintah gagal:', c); });")
    w = cfg["window"]
    if w:
        if view3d and len(w) == 6:
            js.append("api.setCoordSystem(%s, false);" % ", ".join(str(v) for v in w))
        elif len(w) >= 4:
            js.append("fitWindow();")
    if cfg["grid"] is not None:
        js.append(f"api.setGridVisible({'true' if cfg['grid'] else 'false'});")
    if cfg["axes"] is not None:
        a = "true" if cfg["axes"] else "false"
        js.append(f"api.setAxesVisible({a}, {a});")
    if cfg["axis_labels"]:
        lab = list(cfg["axis_labels"]) + ["", "", ""]
        js.append("api.setAxisLabels(%d, %s, %s, %s);" % (
            3 if view3d else 1, json.dumps(lab[0]), json.dumps(lab[1]), json.dumps(lab[2])))
    for name, col in (cfg["colors"] or {}).items():
        r, g, b = to_rgb(col)
        js.append(f"api.setColor({json.dumps(name)}, {r}, {g}, {b});")
    for name, t in (cfg["line_thickness"] or {}).items():
        js.append(f"api.setLineThickness({json.dumps(name)}, {int(t)});")
    for name in cfg["hide"] or []:
        js.append(f"api.setVisible({json.dumps(name)}, false);")
    for name in cfg["fix"] or []:
        js.append(f"api.setFixed({json.dumps(name)}, true, false);")
    js.append("api.setRepaintingActive(true);")
    if cfg["on_load_js"]:
        js.append("// --- JS tambahan ---")
        js.append(cfg["on_load_js"])
    return "\n      ".join(js)


PAGE = r"""<!DOCTYPE html>
<html lang="__LANG__">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>__TITLE__</title>
<style>
  html,body{margin:0;padding:0;background:__BG__;overflow:hidden;}
  __SIZE_CSS__
  #ggb-element{margin:0 auto;}
  #ggb-loading{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
    font:15px/1.4 system-ui,sans-serif;color:#667;pointer-events:none}
  #ggb-loading.err{color:#b00020;pointer-events:auto;padding:1em;text-align:center}
  .ggb-wrap{position:relative;width:100%;height:100%}
</style>
<script src="__DEPLOY__"></script>
</head>
<body>
<div class="ggb-wrap"><div id="ggb-element"></div><div id="ggb-loading">Memuat GeoGebra…</div></div>
<script>
(function () {
  "use strict";
  var RESPONSIVE = __RESPONSIVE__;
  var BRIDGE = __BRIDGE__;
  var ALLOWED = __ALLOWED__;
  var WATCH = __WATCH__;
  var WIN = __WIN__, WIN_MODE = __WINMODE__;
  var params = __PARAMS__;
  var loading = document.getElementById("ggb-loading");
  var api = null;

  function viewport() {
    return { w: Math.max(200, window.innerWidth), h: Math.max(150, window.innerHeight) };
  }
  if (RESPONSIVE) { var v = viewport(); params.width = v.w; params.height = v.h; }

  function post(msg) {
    if (BRIDGE && window.parent !== window) {
      msg.source = "ggb-applet";
      window.parent.postMessage(msg, ALLOWED.indexOf("*") >= 0 ? "*" : ALLOWED[0]);
    }
  }

  // Pasang jendela koordinat. "fit": area WIN selalu terlihat penuh dengan skala x = y.
  function fitWindow() {
    if (!api || !WIN || WIN.length !== 4) return;
    var x0 = WIN[0], x1 = WIN[1], y0 = WIN[2], y1 = WIN[3];
    if (WIN_MODE === "fit") {
      var v = RESPONSIVE ? viewport() : { w: params.width, h: params.height };
      var s = Math.max((x1 - x0) / v.w, (y1 - y0) / v.h);
      var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      x0 = cx - s * v.w / 2; x1 = cx + s * v.w / 2; y0 = cy - s * v.h / 2; y1 = cy + s * v.h / 2;
    }
    api.setCoordSystem(x0, x1, y0, y1);
  }

  params.appletOnLoad = function (ggb) {
    api = ggb;
    window.ggbApi = ggb;
    loading.style.display = "none";
    try {
      __ONLOAD__
    } catch (e) { console.error("[ggb] onLoad:", e); }
    if (BRIDGE && WATCH.length) {
      WATCH.forEach(function (n) {
        api.registerObjectUpdateListener(n, function () {
          var m = { type: "update", name: n, objType: api.getObjectType(n),
            value: api.getValue(n), text: api.getValueString(n) };
          if (m.objType === "point" || m.objType === "vector") { m.x = api.getXcoord(n); m.y = api.getYcoord(n); }
          post(m);
        });
      });
    }
    post({ type: "ready" });
  };

  if (typeof GGBApplet === "undefined") {
    loading.className = "err";
    loading.textContent = "GeoGebra tidak dapat dimuat. Periksa koneksi internet atau lokasi deployggb.js.";
    return;
  }
  var applet = new GGBApplet(params, true);
  __CODEBASE__
  window.addEventListener("load", function () { applet.inject("ggb-element"); });

  if (RESPONSIVE) {
    var t = null;
    window.addEventListener("resize", function () {
      clearTimeout(t);
      t = setTimeout(function () {
        if (api) { var v = viewport(); api.setSize(v.w, v.h); if (WIN_MODE === "fit") fitWindow(); }
      }, 120);
    });
  }

  // ---- Jembatan postMessage: halaman induk dapat mengendalikan applet ----
  // parent: iframe.contentWindow.postMessage({ggb:"evalCommand", args:["A=(1,2)"], id:1}, "*")
  var SAFE = ["evalCommand", "evalCommandGetLabels", "setValue", "getValue", "getValueString",
    "setCoords", "getXcoord", "getYcoord", "setVisible", "setColor", "setFixed", "setTextValue",
    "setCoordSystem", "setGridVisible", "setAxesVisible", "setPerspective", "showToolBar",
    "showAlgebraInput", "showMenuBar", "setMode", "reset", "undo", "redo", "exists",
    "getAllObjectNames", "deleteObject", "startAnimation", "stopAnimation", "setAnimating",
    "getBase64", "getPNGBase64", "setLabelVisible", "setTrace", "setCaption", "setLineThickness",
    "isAnimationRunning", "getObjectType", "getColor", "getVisible", "setUndoPoint", "refreshViews"];
  if (BRIDGE) {
    window.addEventListener("message", function (ev) {
      if (ALLOWED.indexOf("*") < 0 && ALLOWED.indexOf(ev.origin) < 0) return;
      var d = ev.data;
      if (!d || typeof d !== "object" || typeof d.ggb !== "string") return;
      var reply = { type: "result", id: d.id, method: d.ggb };
      if (!api) { reply.error = "belum siap"; }
      else if (SAFE.indexOf(d.ggb) < 0) { reply.error = "metode tidak diizinkan"; }
      else {
        try { reply.result = api[d.ggb].apply(api, d.args || []); }
        catch (e) { reply.error = String(e); }
      }
      if (ev.source) {
        reply.source = "ggb-applet";
        ev.source.postMessage(reply, ev.origin === "null" ? "*" : ev.origin);
      }
    });
  }
})();
</script>
</body>
</html>
"""


def render_page(cfg):
    params, persp, main = build_params(cfg)
    onload = build_onload(cfg, persp, main)
    if cfg["responsive"]:
        size_css = "html,body{width:100%;height:100%;}"
    else:
        size_css = "body{display:flex;justify-content:center;}"
    codebase = ""
    if cfg["codebase"]:
        codebase = "applet.setHTML5Codebase(%s);" % json.dumps(cfg["codebase"])
    rep = {
        "__LANG__": html.escape(cfg["language"] or "id"),
        "__TITLE__": html.escape(cfg["title"]),
        "__BG__": cfg["bg"],
        "__SIZE_CSS__": size_css,
        "__DEPLOY__": html.escape(cfg["deploy_js"], quote=True),
        "__RESPONSIVE__": "true" if cfg["responsive"] else "false",
        "__BRIDGE__": "true" if cfg["bridge"] else "false",
        "__ALLOWED__": json.dumps(cfg["allowed_origins"] or ["*"]),
        "__WATCH__": json.dumps(cfg["watch"] or []),
        "__WIN__": json.dumps(list(cfg["window"]) if cfg["window"] and len(cfg["window"]) == 4 and cfg["view"] != "3d" else None),
        "__WINMODE__": json.dumps(cfg["window_mode"]),
        "__PARAMS__": json.dumps(params, ensure_ascii=False, indent=2).replace("\n", "\n  "),
        "__ONLOAD__": onload,
        "__CODEBASE__": codebase,
    }
    out = PAGE
    for k, v in rep.items():
        out = out.replace(k, v)
    # cegah </script> di dalam string perintah memutus tag
    return out


def official_iframe(cfg):
    """URL iframe resmi geogebra.org untuk material_id (tanpa host sendiri)."""
    b = lambda v: "true" if v else "false"
    w, h = cfg["width"], cfg["height"]
    border = (cfg["border_color"] or "#ffffff").lstrip("#")
    return ("https://www.geogebra.org/material/iframe/id/%s/width/%d/height/%d/border/%s"
            "/sfsb/%s/szb/%s/smb/%s/stb/%s/stbh/false/ai/%s/asb/%s/sri/%s/rc/%s/ld/%s/sdz/%s/ctl/%s") % (
        cfg["material_id"], w, h, border, b(cfg["fullscreen_button"]), b(cfg["zoom_buttons"]),
        b(cfg["menu"]), b(cfg["toolbar"]), b(cfg["input"] or cfg["sidebar"]), b(cfg["stylebar"]),
        b(cfg["reset_button"]), b(cfg["right_click"]), b(cfg["label_drag"]), b(cfg["pan_zoom"]),
        b(cfg["play_button"]))


def iframe_snippet(src, cfg, title, srcdoc=None):
    """srcdoc != None: halaman applet ditanam di atribut srcdoc (tanpa berkas terpisah)."""
    aspect = cfg["aspect"] or f"{cfg['width']}/{cfg['height']}"
    attr = (f'srcdoc="{html.escape(srcdoc, quote=True)}"' if srcdoc is not None
            else f'src="{html.escape(src, quote=True)}"')
    return (
        f'<!-- GeoGebra: {html.escape(title)} -->\n'
        f'<div style="position:relative;width:100%;max-width:{cfg["width"]}px;aspect-ratio:{aspect};margin:1em auto;">\n'
        f'  <iframe {attr} title="{html.escape(title, quote=True)}"\n'
        f'    style="position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:{cfg["border_radius"]}px;"\n'
        f'    loading="lazy" allow="fullscreen" allowfullscreen scrolling="no"></iframe>\n'
        f'</div>\n')


DEMO = r"""<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pratinjau embed — __TITLE__</title>
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:900px;margin:2em auto;padding:0 1em;color:#222}
pre{background:#f4f4f6;padding:1em;overflow:auto;border-radius:8px;font-size:13px}
#log{font:13px monospace;background:#111;color:#9f9;padding:.6em;border-radius:6px;min-height:3em;white-space:pre-wrap}</style>
</head><body>
<h1>__TITLE__</h1>
<p>Contoh applet yang di-embed lewat <code>&lt;iframe&gt;</code> di dalam teks modul.</p>
__SNIPPET__
<h3>Kode embed</h3>
<pre>__SNIPPET_ESC__</pre>
<h3>Uji jembatan postMessage</h3>
<input id="cmd" value="P=(1,1)" style="width:60%"> <button id="go">evalCommand</button>
<div id="log"></div>
<script>
var fr = document.querySelector("iframe"), log = document.getElementById("log");
window.addEventListener("message", function (e) {
  if (e.data && e.data.source === "ggb-applet") log.textContent += JSON.stringify(e.data) + "\n";
});
document.getElementById("go").onclick = function () {
  fr.contentWindow.postMessage({ ggb: "evalCommand", args: [document.getElementById("cmd").value], id: Date.now() }, "*");
};
</script>
</body></html>
"""


def load_cfg(args):
    cfg = dict(DEFAULTS)
    if args.spec:
        with open(args.spec, encoding="utf-8") as fh:
            spec = json.load(fh)
        unknown = set(spec) - set(DEFAULTS)
        if unknown:
            raise SystemExit("Kunci spec tidak dikenal: " + ", ".join(sorted(unknown)))
        cfg.update(spec)
    cli = vars(args)
    for k in DEFAULTS:
        v = cli.get(k)
        if v is not None and v is not False and v != []:
            cfg[k] = v
    # flag yang bisa dimatikan
    for k in ("pan_zoom", "bridge", "responsive", "undo_redo"):
        if cli.get("no_" + k):
            cfg[k] = False
    if args.cmd:
        cfg["commands"] = list(cfg["commands"]) + split_commands(args.cmd)
    if args.cmd_file:
        with open(args.cmd_file, encoding="utf-8") as fh:
            cfg["commands"] = list(cfg["commands"]) + split_commands(fh.read())
    if isinstance(cfg["commands"], str):
        cfg["commands"] = split_commands(cfg["commands"])
    if args.ggb:
        with open(args.ggb, "rb") as fh:
            cfg["ggb_base64"] = base64.b64encode(fh.read()).decode()
    if args.color:
        for pair in args.color:
            n, _, c = pair.partition(":")
            cfg["colors"] = dict(cfg["colors"], **{n.strip(): c.strip()})
    if args.full_ui:
        cfg.update(sidebar=True, toolbar=True, keyboard=True, menu=True, input=True,
                   zoom_buttons=True, fullscreen_button=True, reset_button=True, right_click=True,
                   stylebar=True)
    if cfg["app"] not in APPS:
        raise SystemExit(f"app harus salah satu dari: {', '.join(APPS)}")
    if cfg["app"] == "3d":
        cfg["view"] = "3d"
    return cfg


def main():
    ap = argparse.ArgumentParser(description="Buat applet GeoGebra siap-iframe (HTML mandiri).")
    ap.add_argument("--spec", help="file JSON berisi kunci seperti DEFAULTS")
    ap.add_argument("--cmd", help="perintah GeoGebra, dipisah ';' atau baris baru")
    ap.add_argument("--cmd-file", help="file teks berisi perintah GeoGebra")
    ap.add_argument("--title")
    ap.add_argument("--app", choices=APPS)
    ap.add_argument("--view", choices=["2d", "3d"])
    ap.add_argument("--window", nargs="+", type=float, metavar="N",
                    help="xmin xmax ymin ymax (3D: + zmin zmax)")
    ap.add_argument("--window-mode", choices=["fit", "exact"])
    ap.add_argument("--width", type=int)
    ap.add_argument("--height", type=int)
    ap.add_argument("--language")
    ap.add_argument("--perspective")
    ap.add_argument("--custom-toolbar")
    ap.add_argument("--material-id")
    ap.add_argument("--filename", help="URL/path .ggb yang dimuat saat runtime")
    ap.add_argument("--ggb", help="tanam file .ggb lokal sebagai base64")
    ap.add_argument("--color", action="append", help="nama:warna, boleh berulang")
    ap.add_argument("--hide", nargs="+")
    ap.add_argument("--fix", nargs="+")
    ap.add_argument("--watch", nargs="+", help="objek yang perubahannya dikirim ke halaman induk")
    ap.add_argument("--allowed-origins", nargs="+")
    ap.add_argument("--axis-labels", nargs="+")
    ap.add_argument("--on-load-js", help="JS tambahan (variabel api)")
    ap.add_argument("--codebase", help="setHTML5Codebase untuk bundle offline/versi tetap")
    ap.add_argument("--deploy-js", help="lokasi deployggb.js (bawaan geogebra.org)")
    ap.add_argument("--embed-src", help="URL publik index.html untuk snippet iframe")
    ap.add_argument("--aspect", help="rasio pembungkus iframe, mis. 16/9")
    ap.add_argument("--bg")
    ap.add_argument("--border-color")
    ap.add_argument("--border-radius", type=int)
    ap.add_argument("--rounding")
    ap.add_argument("--scale", type=float)
    ap.add_argument("--capture", type=int)
    for flag, hlp in [("sidebar", "tampilkan Algebra View (sidebar)"),
                      ("input", "baris input aljabar"),
                      ("keyboard", "papan ketik virtual"),
                      ("toolbar", "toolbar alat"),
                      ("menu", "menu bar"),
                      ("stylebar", "style bar"),
                      ("zoom-buttons", "tombol zoom"),
                      ("fullscreen-button", "tombol layar penuh"),
                      ("reset-button", "ikon reset"),
                      ("table", "tabel nilai"),
                      ("right-click", "izinkan klik kanan"),
                      ("label-drag", "izinkan geser label"),
                      ("play-button", "pratinjau + tombol play"),
                      ("full-ui", "nyalakan semua UI")]:
        ap.add_argument("--" + flag, action="store_true", help=hlp)
    ap.add_argument("--grid", type=int, choices=[0, 1])
    ap.add_argument("--axes", type=int, choices=[0, 1])
    for k in ("pan-zoom", "bridge", "responsive", "undo-redo"):
        ap.add_argument("--no-" + k, action="store_true")
    ap.add_argument("-o", "--out", default="ggb-applet", help="folder keluaran")
    ap.add_argument("--official-iframe", action="store_true",
                    help="dengan --material-id: buat snippet iframe resmi geogebra.org saja")
    args = ap.parse_args()
    if args.grid is not None:
        args.grid = bool(args.grid)
    if args.axes is not None:
        args.axes = bool(args.axes)
    cfg = load_cfg(args)
    # grid/axes False harus tetap diteruskan (load_cfg melewatkan False)
    if args.grid is False:
        cfg["grid"] = False
    if args.axes is False:
        cfg["axes"] = False

    os.makedirs(args.out, exist_ok=True)
    title = cfg["title"]
    report = {"out": os.path.abspath(args.out), "files": [], "commands": len(cfg["commands"])}

    if args.official_iframe:
        if not cfg["material_id"]:
            raise SystemExit("--official-iframe memerlukan --material-id")
        src = official_iframe(cfg)
        snip = iframe_snippet(src, cfg, title)
    else:
        page = render_page(cfg)
        if "</script" in json.dumps(cfg["commands"]).lower() or "</script" in (cfg["on_load_js"] or "").lower():
            raise SystemExit("Perintah/JS tidak boleh berisi '</script'.")
        p = os.path.join(args.out, "index.html")
        with open(p, "w", encoding="utf-8") as fh:
            fh.write(page)
        report["files"].append(p)
        src = cfg["embed_src"] or "index.html"
        snip = iframe_snippet(src, cfg, title)
        # versi mandiri: tidak butuh index.html terpisah (aman dibuka lokal / ditempel ke LMS)
        p = os.path.join(args.out, "embed-inline.html")
        with open(p, "w", encoding="utf-8") as fh:
            fh.write(iframe_snippet(src, cfg, title, srcdoc=page))
        report["files"].append(p)

    p = os.path.join(args.out, "embed.html")
    with open(p, "w", encoding="utf-8") as fh:
        fh.write(snip)
    report["files"].append(p)
    demo = (DEMO.replace("__TITLE__", html.escape(title))
                .replace("__SNIPPET_ESC__", html.escape(snip))
                .replace("__SNIPPET__", snip))
    p = os.path.join(args.out, "demo.html")
    with open(p, "w", encoding="utf-8") as fh:
        fh.write(demo)
    report["files"].append(p)
    report["iframe_src"] = src
    print(json.dumps(report, ensure_ascii=False))


if __name__ == "__main__":
    main()
