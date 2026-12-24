"""Memantau folder web, mencetak PDF/DOCX yang masuk, lalu menghapusnya dari server.

    python print_monitor.py          jalankan terus
    python print_monitor.py --cek    periksa koneksi, printer, dan program pendukung
"""

import configparser
import json
import logging
import logging.handlers
import os
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

WINDOWS = sys.platform == "win32"
FOLDER = Path(__file__).resolve().parent
DATA = FOLDER / "data"
ARSIP = DATA / "arsip"
STATUS = DATA / "sudah_dicetak.json"

MAKS_PERCOBAAN = 3
BATAS_PROSES = 600  # detik, untuk satu kali konversi atau pengiriman ke printer
PORT_KUNCI = 47653  # mencegah dua program berjalan bersamaan (cetak dobel)

log = logging.getLogger("print-monitor")


class Gagal(Exception):
    """Kesalahan yang pesannya cukup ditampilkan tanpa traceback."""


# ---------------------------------------------------------------- server

class TanpaRedirect(urllib.request.HTTPRedirectHandler):
    """Redirect ditolak supaya token tidak ikut terkirim ke alamat lain."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise Gagal(f"Server mengalihkan ke {newurl}. Pakai alamat akhir itu sebagai url di config.ini")


class Server:
    def __init__(self, url, token):
        self.url = url
        self.headers = {"X-Print-Token": token, "User-Agent": "print-monitor/1.0"}
        self.opener = urllib.request.build_opener(TanpaRedirect)

    def _buka(self, action, form=None, **query):
        url = self.url + "?" + urllib.parse.urlencode({"action": action, **query})
        data = urllib.parse.urlencode(form).encode() if form else None
        return self.opener.open(urllib.request.Request(url, data, self.headers), timeout=60)

    def daftar(self):
        try:
            with self._buka("list") as r:
                return json.load(r)["files"]
        except urllib.error.HTTPError as e:
            raise Gagal(f"Server menjawab {e.code}: {_pesan(e)}") from e
        except (ValueError, KeyError, TypeError) as e:
            raise Gagal("Jawaban server bukan dari api.php. Periksa url di config.ini") from e

    def unduh(self, file, tujuan):
        with self._buka("download", id=file["id"]) as r, open(tujuan, "wb") as f:
            shutil.copyfileobj(r, f)
        if tujuan.stat().st_size != file["size"]:
            raise Gagal("unduhan tidak lengkap")
        with open(tujuan, "rb") as f:
            awal = f.read(1024)
        if not (b"%PDF-" in awal if tujuan.suffix == ".pdf" else awal.startswith(b"PK")):
            raise Gagal(f"isi file bukan {tujuan.suffix[1:].upper()} yang sah")

    def hapus(self, id_, version):
        """Kembalikan None bila file versi ini sudah tidak ada di server, atau pesan kesalahan."""
        try:
            with self._buka("delete", form={"id": id_, "version": version}):
                return None
        except urllib.error.HTTPError as e:
            # 404: sudah tidak ada. 409: diganti file baru, yang akan dicetak sendiri.
            if e.code in (404, 409):
                return None
            return f"{e.code}: {_pesan(e)}"
        except OSError as e:
            return str(e)


def _pesan(e):
    try:
        return json.load(e)["error"]
    except (ValueError, KeyError, TypeError, OSError):
        return e.reason


# ---------------------------------------------------------------- DOCX -> PDF

def cari_program(diatur, nama, lokasi):
    if diatur:
        if not Path(diatur).is_file():
            raise Gagal(f"Program tidak ditemukan: {diatur}")
        return diatur
    for n in nama:
        if ketemu := shutil.which(n):
            return ketemu
    for var in ("ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA"):
        if os.environ.get(var) and (p := Path(os.environ[var], lokasi)).is_file():
            return str(p)
    return None


def ada_word():
    if not WINDOWS:
        return False
    import winreg
    try:
        winreg.CloseKey(winreg.OpenKey(winreg.HKEY_CLASSES_ROOT, r"Word.Application\CLSID"))
        return True
    except OSError:
        return False


def word_ke_pdf(sumber, tujuan):
    """Dijalankan di proses terpisah agar Word yang macet bisa diberi batas waktu."""
    import win32com.client
    word = win32com.client.DispatchEx("Word.Application")
    try:
        word.Visible = False
        word.DisplayAlerts = 0
        word.AutomationSecurity = 3  # matikan macro
        # Kata sandi palsu: dokumen terkunci langsung gagal, bukan menampilkan dialog.
        # Urutan: FileName, ConfirmConversions, ReadOnly, AddToRecentFiles, PasswordDocument
        doc = word.Documents.Open(sumber, False, True, False, "-")
        doc.ExportAsFixedFormat(tujuan, 17)  # 17 = PDF
        doc.Close(0)
    finally:
        word.Quit(0)


def ke_pdf(docx, cfg):
    pdf = docx.with_suffix(".pdf")
    if ada_word():
        perintah = [sys.executable, str(Path(__file__).resolve()), "--word", str(docx), str(pdf)]
    elif lo := cari_libreoffice(cfg):
        profil = (docx.parent / "profil-lo").as_uri()
        perintah = [lo, f"-env:UserInstallation={profil}", "--headless",
                    "--convert-to", "pdf", "--outdir", str(docx.parent), str(docx)]
    else:
        raise Gagal("untuk DOCX perlu Microsoft Word atau LibreOffice terpasang")
    hasil = subprocess.run(perintah, capture_output=True, text=True, errors="replace",
                           timeout=BATAS_PROSES)
    if hasil.returncode or not pdf.is_file():
        raise Gagal(f"konversi DOCX gagal: {hasil.stderr.strip()[-300:]}")
    return pdf


def cari_libreoffice(cfg):
    return cari_program(cfg["program"]["libreoffice"], ["soffice", "libreoffice"],
                        "LibreOffice/program/soffice.exe")


def cari_sumatra(cfg):
    return cari_program(cfg["program"]["sumatra"], ["SumatraPDF"], "SumatraPDF/SumatraPDF.exe")


# ---------------------------------------------------------------- mencetak

def tunggu_antrean(masih_ada, printer):
    """Tunggu sampai pekerjaan cetak keluar dari antrean (mis. kertas habis = tetap menunggu)."""
    mulai = ingatkan = time.monotonic()
    while masih_ada():
        if time.monotonic() - ingatkan > 120:
            ingatkan = time.monotonic()
            log.warning("Masih di antrean %s selama %d menit. Periksa kertas, tinta, dan kabel printer",
                        printer, (ingatkan - mulai) // 60)
        time.sleep(1)


def cetak_windows(pdf, cfg):
    import win32print
    sumatra = cari_sumatra(cfg)
    if not sumatra:
        raise Gagal("SumatraPDF belum terpasang")
    printer = cfg["cetak"]["printer"] or win32print.GetDefaultPrinter()
    SELESAI = 0x80 | 0x1000  # JOB_STATUS_PRINTED | JOB_STATUS_COMPLETE

    try:
        h = win32print.OpenPrinter(printer)
    except win32print.error as e:
        raise Gagal(f"printer '{printer}' tidak bisa dibuka: {e.strerror}") from e
    try:
        def antrean():
            return {j["JobId"]: j["Status"] for j in win32print.EnumJobs(h, 0, 999, 1)}

        lama = set(antrean())
        baru = set()
        proses = subprocess.Popen([sumatra, "-print-to", printer, "-print-settings",
                                   cfg["cetak"]["pengaturan"], "-silent", str(pdf)])
        batas = time.monotonic() + BATAS_PROSES
        while proses.poll() is None:
            baru |= set(antrean()) - lama
            if time.monotonic() > batas:
                proses.kill()
                raise Gagal("SumatraPDF tidak selesai, dihentikan")
            time.sleep(0.1)
        baru |= set(antrean()) - lama
        if proses.returncode:
            raise Gagal(f"SumatraPDF gagal mencetak (kode {proses.returncode})")
        if not baru:
            log.warning("Pekerjaan cetak tidak sempat terlihat di antrean %s", printer)

        def masih_ada():
            sekarang = antrean()
            return any(j in sekarang and not sekarang[j] & SELESAI for j in baru)

        tunggu_antrean(masih_ada, printer)
    finally:
        win32print.ClosePrinter(h)


def cetak_cups(pdf, cfg):
    """Linux dan macOS."""
    printer = cfg["cetak"]["printer"]
    env = {**os.environ, "LC_ALL": "C"}
    perintah = ["lp", *(["-d", printer] if printer else []), "-o", "fit-to-page", str(pdf)]
    hasil = subprocess.run(perintah, capture_output=True, text=True, env=env, timeout=BATAS_PROSES)
    cocok = re.search(r"request id is (\S+)", hasil.stdout)
    if hasil.returncode or not cocok:
        raise Gagal(f"lp gagal: {hasil.stderr.strip()}")
    pekerjaan = cocok[1]

    def masih_ada():
        r = subprocess.run(["lpstat", "-W", "not-completed", "-o"], capture_output=True,
                           text=True, env=env, timeout=60)
        # lpstat gagal = tidak diketahui, jadi anggap masih ada.
        return bool(r.returncode) or pekerjaan in r.stdout.split()

    tunggu_antrean(masih_ada, printer or "default")


# ---------------------------------------------------------------- alur utama

class Monitor:
    def __init__(self, cfg, server):
        self.cfg = cfg
        self.server = server
        self.terlihat = {}   # id -> versi pada pemeriksaan sebelumnya
        self.gagal = {}      # (id, versi) -> jumlah percobaan
        self.gagal_hapus = {}  # id -> pesan terakhir
        try:
            self.dicetak = json.loads(STATUS.read_text("utf-8"))  # id -> versi, menunggu dihapus
        except FileNotFoundError:
            self.dicetak = {}

    def simpan(self):
        sementara = STATUS.with_suffix(".tmp")
        sementara.write_text(json.dumps(self.dicetak), "utf-8")
        os.replace(sementara, STATUS)

    def hapus(self, id_, nama):
        if salah := self.server.hapus(id_, self.dicetak[id_]):
            if self.gagal_hapus.get(id_) != salah:  # cukup sekali per masalah
                log.error("Gagal menghapus %s di server (%s), akan terus dicoba", nama, salah)
            self.gagal_hapus[id_] = salah
            return
        self.gagal_hapus.pop(id_, None)
        del self.dicetak[id_]
        self.simpan()
        log.info("Dihapus dari server: %s", nama)

    def periksa(self):
        files = self.server.daftar()
        sebelumnya, self.terlihat = self.terlihat, {f["id"]: f["version"] for f in files}

        # Catatan untuk file yang sudah hilang dari server tidak diperlukan lagi.
        if usang := set(self.dicetak) - set(self.terlihat):
            for id_ in usang:
                del self.dicetak[id_]
            self.simpan()

        for f in files:
            kunci = f["id"], f["version"]
            if self.dicetak.get(f["id"]) == f["version"]:
                self.hapus(f["id"], f["name"])  # sudah dicetak, tadi gagal dihapus
            elif sebelumnya.get(f["id"]) != f["version"]:
                continue  # baru muncul atau masih diunggah; tunggu sampai ukurannya tetap
            elif self.gagal.get(kunci, 0) < MAKS_PERCOBAAN:
                self.proses(f, kunci)

    def proses(self, f, kunci):
        log.info("Mencetak: %s", f["name"])
        nama = re.sub(r'[\\/:*?"<>|\x00-\x1f]', "_", f["name"])
        try:
            with tempfile.TemporaryDirectory(dir=DATA, ignore_cleanup_errors=True) as tmp:
                # Nama sementara dibuat pendek dan sederhana agar aman untuk semua program.
                asli = Path(tmp) / ("dokumen" + Path(nama).suffix.lower())
                self.server.unduh(f, asli)
                pdf = asli if asli.suffix == ".pdf" else ke_pdf(asli, self.cfg)
                (cetak_windows if WINDOWS else cetak_cups)(pdf, self.cfg)

                # Catat dulu sebelum menghapus: bila koneksi putus, file tidak tercetak dua kali.
                self.dicetak[f["id"]] = f["version"]
                self.simpan()
                log.info("Selesai dicetak: %s", f["name"])
                self.arsipkan(asli, nama)
        except (Gagal, OSError, subprocess.SubprocessError) as e:
            if self.dicetak.get(f["id"]) != f["version"]:
                n = self.gagal[kunci] = self.gagal.get(kunci, 0) + 1
                log.error("Gagal mencetak %s (percobaan %d/%d): %s", f["name"], n, MAKS_PERCOBAAN, e)
                if n == MAKS_PERCOBAAN:
                    log.error("%s dilewati dan tetap ada di server. Unggah ulang atau "
                              "jalankan ulang program untuk mencoba lagi", f["name"])
                return
            log.warning("Sudah dicetak, tetapi ada masalah sesudahnya: %s", e)
        self.hapus(f["id"], f["name"])

    def arsipkan(self, asli, nama):
        hari = self.cfg["cetak"].getint("arsip_hari")
        if hari <= 0:
            return
        ARSIP.mkdir(exist_ok=True)
        tujuan = ARSIP / f"{time.strftime('%Y%m%d-%H%M%S')} {nama[-120:]}"
        shutil.copyfile(asli, tujuan)
        for lama in ARSIP.iterdir():
            if lama.is_file() and lama.stat().st_mtime < time.time() - hari * 86400:
                lama.unlink()


def baca_config():
    path = FOLDER / "config.ini"
    if not path.is_file():
        raise Gagal("config.ini belum ada. Salin config.example.ini menjadi config.ini")
    cfg = configparser.ConfigParser(interpolation=None)
    cfg.read_dict({
        "server": {"url": "", "token": ""},
        "cetak": {"printer": "", "interval": "10", "pengaturan": "fit", "arsip_hari": "7"},
        "program": {"sumatra": "", "libreoffice": ""},
    })
    cfg.read(path, "utf-8-sig")
    if not cfg["server"]["url"] or cfg["server"]["token"] in ("", "GANTI_TOKEN_INI"):
        raise Gagal("url atau token di config.ini belum diisi")
    try:
        if cfg["cetak"].getint("interval") < 1:
            raise ValueError
        cfg["cetak"].getint("arsip_hari")
    except ValueError:
        raise Gagal("interval dan arsip_hari di config.ini harus berupa angka") from None
    return cfg


def cek(cfg, server):
    if WINDOWS:
        import win32print
        nama = [p[2] for p in win32print.EnumPrinters(
            win32print.PRINTER_ENUM_LOCAL | win32print.PRINTER_ENUM_CONNECTIONS)]
        print("Printer     :", ", ".join(nama) or "TIDAK ADA")
        try:
            print("Default     :", win32print.GetDefaultPrinter())
        except win32print.error:
            print("Default     : belum diatur")
        print("SumatraPDF  :", cari_sumatra(cfg) or "TIDAK DITEMUKAN (wajib)")
        print("Word        :", "ada" if ada_word() else "tidak ada")
    else:
        subprocess.run(["lpstat", "-p", "-d"])
    print("LibreOffice :", cari_libreoffice(cfg) or "tidak ada")
    files = server.daftar()
    print(f"Server      : OK, {len(files)} file menunggu")
    for f in files:
        print("   -", f["name"])


def siapkan_log():
    DATA.mkdir(exist_ok=True)
    if sys.stdout:  # None bila dijalankan dengan pythonw
        sys.stdout.reconfigure(errors="replace")
    keluaran = [logging.handlers.RotatingFileHandler(
        DATA / "print-monitor.log", maxBytes=1_000_000, backupCount=3, encoding="utf-8")]
    if sys.stdout:
        keluaran.append(logging.StreamHandler(sys.stdout))
    logging.basicConfig(level=logging.INFO, handlers=keluaran,
                        format="%(asctime)s %(levelname)-7s %(message)s", datefmt="%Y-%m-%d %H:%M:%S")


def main():
    if sys.argv[1:2] == ["--word"]:
        return word_ke_pdf(*sys.argv[2:4])

    siapkan_log()
    try:
        cfg = baca_config()
        server = Server(cfg["server"]["url"], cfg["server"]["token"])
        if "--cek" in sys.argv:
            return cek(cfg, server)
        kunci = socket.socket()
        try:
            kunci.bind(("127.0.0.1", PORT_KUNCI))
        except OSError:
            raise Gagal("Print monitor sudah berjalan di PC ini") from None
        monitor = Monitor(cfg, server)
    except (Gagal, OSError, ValueError, configparser.Error) as e:
        log.error("%s", e)
        return 1

    interval = cfg["cetak"].getint("interval")
    log.info("Memantau %s setiap %d detik. Ctrl+C untuk berhenti", cfg["server"]["url"], interval)
    masalah = None
    try:
        while True:
            try:
                monitor.periksa()
                if masalah:
                    log.info("Tersambung kembali ke server")
                masalah = None
            except (Gagal, OSError) as e:
                if str(e) != masalah:  # jangan penuhi log saat internet mati
                    log.error("%s", e)
                masalah = str(e)
            except Exception:
                log.exception("Kesalahan tak terduga, program tetap berjalan")
            time.sleep(interval)
    except KeyboardInterrupt:
        log.info("Berhenti")


if __name__ == "__main__":
    sys.exit(main())
