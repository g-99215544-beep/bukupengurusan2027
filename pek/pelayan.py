"""Pelayan khusus untuk pratonton tempatan buku dan pek SK Sri Aman."""
import argparse
import json
import mimetypes
import os
import sys
import threading
import time
import webbrowser
from collections import deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import urlopen

from padanan import PDF_ASAL, Padanan, baca_guru, pilih_babak
from tugasan import ROOT, muat_pek

AWAM = Path(__file__).resolve().parent / "public"
BUKU = ("index.html", "ajk.js", "bertugas.js", "data.js", "profil.js")
CSP = ("default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; "
       "form-action 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'; "
       "img-src 'self' data: blob:; script-src 'self'; font-src 'self'")


def fail_awam():
    laluan = {"/" + f: ROOT / f for f in BUKU}
    laluan["/"] = ROOT / "index.html"
    for f in (ROOT / "assets").rglob("*.png"):
        if f.resolve().is_relative_to(ROOT / "assets"):
            laluan["/" + f.relative_to(ROOT).as_posix()] = f
    for f in AWAM.rglob("*"):
        if (f.is_file() and f.resolve().is_relative_to(AWAM)
                and f.suffix in {".html", ".js", ".css", ".webp", ".woff2", ".svg", ".txt", ".json", ".mp3"}):
            rel = f.relative_to(AWAM).as_posix()
            # /pek/public/ ialah laluan yang sama seperti di GitHub Pages.
            laluan["/pek/" + rel] = laluan["/pek/public/" + rel] = f
    laluan["/pek/"] = laluan["/pek/public/"] = AWAM / "index.html"
    return laluan


class Had:
    """Had cubaan bagi komputer setempat. Cubaan berjaya tidak menghabiskan kuota."""
    def __init__(self):
        self.gagal = deque()
        self.kunci = threading.Lock()

    def semak(self, padanan, digit, nama):
        with self.kunci:
            kini = time.monotonic()
            while self.gagal and self.gagal[0] <= kini - 60:
                self.gagal.popleft()
            if len(self.gagal) >= 8:
                return 429, {"ralat": "had", "saat": max(1, 61 - int(kini - self.gagal[0]))}
            status, hasil = padanan.cari(digit, nama)
            if status != 200:
                self.gagal.append(kini)
            return status, hasil


class Permintaan(BaseHTTPRequestHandler):
    server_version = "PekSKSA"
    sys_version = ""

    def log_message(self, *args):
        # Jangan log permintaan, termasuk pertanyaan yang tersalah dihantar dalam URL.
        pass

    def sah(self):
        hos = self.headers.get("Host", "")
        if hos not in self.server.hos:
            return False
        asal = self.headers.get("Origin")
        return not asal or asal == "http://" + hos

    def balas(self, kod, data=b"", jenis="text/plain; charset=utf-8", tambahan=None):
        self.send_response(kod)
        self.send_header("Content-Type", jenis)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "private, no-store" if not jenis.startswith(("image/", "font/")) else "private, max-age=3600")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        if self.path.startswith("/pek"):
            self.send_header("Content-Security-Policy", CSP)
        for k, v in (tambahan or {}).items():
            self.send_header(k, str(v))
        self.end_headers()
        if self.command != "HEAD":
            try:
                self.wfile.write(data)
            except (ConnectionError, TimeoutError):
                pass

    def data(self, kod, hasil):
        tambahan = {"Retry-After": hasil["saat"]} if kod == 429 else {}
        self.balas(kod, json.dumps(hasil, ensure_ascii=False).encode("utf-8"),
                   "application/json; charset=utf-8", tambahan)

    def do_GET(self):
        if not self.sah():
            return self.balas(403)
        nama = urlsplit(self.path).path
        if nama == "/pek":
            return self.balas(302, tambahan={"Location": "/pek/"})
        if nama == "/api/pek":
            return self.balas(405, tambahan={"Allow": "POST"})
        if nama == "/api/status":
            return self.balas(200, b"SKSA-PEK-2027")
        if nama == "/favicon.ico":
            return self.balas(204)
        fail = self.server.awam.get(nama)
        if not fail or not fail.is_file():
            return self.balas(404, b"Halaman tidak dijumpai.")
        jenis = {".js": "text/javascript", ".mp3": "audio/mpeg", ".woff2": "font/woff2", ".webp": "image/webp"}.get(
            fail.suffix, mimetypes.guess_type(fail.name)[0] or "application/octet-stream")
        if jenis.startswith("text/"):
            jenis += "; charset=utf-8"
        self.balas(200, fail.read_bytes(), jenis)

    do_HEAD = do_GET

    def do_POST(self):
        if not self.sah() or self.headers.get("Sec-Fetch-Site", "same-origin") not in ("same-origin", "none"):
            return self.balas(403)
        if self.path != "/api/pek":
            return self.balas(404)
        if self.headers.get_content_type() != "application/json":
            return self.data(415, {"ralat": "format"})
        try:
            panjang = int(self.headers.get("Content-Length", "0"))
            if not 1 <= panjang <= 512 or self.headers.get("Transfer-Encoding"):
                raise ValueError()
            body = json.loads(self.rfile.read(panjang))
            if not isinstance(body, dict) or set(body) - {"digit", "nama"}:
                raise ValueError()
        except (ValueError, UnicodeError):
            return self.data(400, {"ralat": "format"})
        self.data(*self.server.had.semak(self.server.padanan, body.get("digit"), body.get("nama", "")))


def pelayan(padanan, port=2027):
    srv = ThreadingHTTPServer(("127.0.0.1", port), Permintaan)
    srv.hos = {f"{h}:{srv.server_port}" for h in ("127.0.0.1", "localhost")}
    srv.awam, srv.had, srv.padanan = fail_awam(), Had(), padanan
    return srv


def utama():
    p = argparse.ArgumentParser(description="Pek Tugasan SK Sri Aman 2027")
    p.add_argument("--pdf", type=Path, default=Path(os.environ.get("SKSA_PDF", PDF_ASAL)))
    p.add_argument("--port", type=int, default=2027)
    p.add_argument("--buka", action="store_true")
    args = p.parse_args()
    url = f"http://127.0.0.1:{args.port}"
    if args.buka:
        try:
            with urlopen(url + "/api/status", timeout=1) as status:
                if status.read(32) == b"SKSA-PEK-2027":
                    webbrowser.open(url + "/pek/")
                    return
        except OSError:
            pass
    if not args.pdf.is_file():
        sys.exit("Fail nama guru tidak dijumpai. Pilih PDF melalui pilihan --pdf.")
    senarai = pilih_babak(muat_pek())
    pemadan = Padanan(senarai, baca_guru(args.pdf))
    with pelayan(pemadan, args.port) as srv:
        print(f"{len(senarai)} pek sedia di {url}/pek/  |  Ctrl+C untuk berhenti.", flush=True)
        if args.buka:
            webbrowser.open(url + "/pek/")
        try:
            srv.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    utama()
