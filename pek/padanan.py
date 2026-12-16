"""Padanan setempat sahaja. PDF dan nombor pengenalan tidak disimpan dalam projek."""
import hashlib
import hmac
import json
import re
import secrets
from collections import defaultdict
from pathlib import Path

import pdfplumber
from nama import kunci
from tugasan import PENTADBIR, ROOT

PDF_ASAL = Path.home() / "Downloads" / "Telegram Desktop" / "senarai nama guru akp SKSA (no. ic).pdf"


POTRET = {v[2] for v in PENTADBIR.values()}


def pilih_babak(pek):
    """Gunakan avatar sekolah. Nama baharu dirujuk mengikut BIN/BINTI atau A/L dan A/P."""
    asal = json.loads((ROOT / "sumber/data-seed-2026.json").read_text(encoding="utf-8-sig"))
    avatar = {kunci(g["nama"]): g.get("avatar", "") for g in asal["guru"].values()}
    for nama, senarai in pek.items():
        ikon = avatar.get(kunci(nama), "")
        if ikon.startswith("👨") or (not ikon and re.search(r"\b(?:BIN|A/L)\b", nama)):
            versi = "l"
        elif ikon.startswith("👩") or (not ikon and re.search(r"\b(?:BINTI|BT|A/P)\b", nama)):
            # Pilihan pakaian ilustrasi mengikut panduan sekolah. BT ialah singkatan BINTI.
            versi = "p" if re.search(r"\b(?:BINTI|BT)\b", nama.upper()) else "r"
        else:
            raise ValueError("Semak avatar guru baharu dalam rekod sekolah.")
        for rekod in senarai:
            no = rekod.pop("seni")
            # Kad pentadbir (GB, PKP, PK HEM, PK Koko) memakai potret kartun pemegangnya sendiri.
            khas = f"seni/babak/k-{no:02}.webp"
            potret = rekod["tajuk"] in POTRET and (ROOT / "pek/public" / khas).exists()
            rekod["gambar"] = khas if potret else f"seni/babak/{versi}-{no:02}.webp"
    return pek


def baca_guru(lokasi=PDF_ASAL):
    """Baca jadual dua lajur guru sahaja. Langkau jadual AKP."""
    with pdfplumber.open(lokasi) as pdf:
        for halaman in pdf.pages:
            for jadual in halaman.extract_tables():
                if len(jadual[0]) != 7 or jadual[0].count("NAMA") != 2:
                    continue
                for lajur in (0, 4):
                    nama = hujung = ""
                    for row in jadual[1:]:
                        bil, teks, no = (s or "" for s in row[lajur:lajur + 3])
                        if bil:
                            if nama:
                                yield nama, hujung
                            digit = re.sub(r"[-\s]", "", no)
                            if not re.fullmatch(r"[0-9]{12}", digit) or not teks:
                                raise ValueError("Semak format jadual nama guru dalam PDF.")
                            nama, hujung = " ".join(teks.split()), digit[-4:]
                        elif teks and nama:  # Ada nama yang bersambung ke baris seterusnya.
                            nama += " " + " ".join(teks.split())
                    if nama:
                        yield nama, hujung


class Padanan:
    """Indeks dikunci dengan kunci rawak baharu setiap kali pelayan dimulakan."""
    def __init__(self, semua, baris):
        self._rahsia = secrets.token_bytes(32)
        self._indeks = defaultdict(list)
        self._pek = semua
        nama_pek = {kunci(n): n for n in semua}
        if not nama_pek or len(nama_pek) != len(semua):
            raise ValueError("Semak nama yang bertindih dalam jadual tugas.")
        digunakan = set()
        for nama, hujung in baris:
            nama_sebenar = nama_pek.get(kunci(nama))
            if nama_sebenar is None:
                continue
            if nama_sebenar in digunakan or not re.fullmatch(r"[0-9]{4}", hujung):
                raise ValueError("Rekod tidak sah atau berulang. Semak padanan nama.")
            self._indeks[self._tag(hujung)].append(nama_sebenar)
            digunakan.add(nama_sebenar)
        if len(digunakan) != len(semua):
            raise ValueError(f"{len(semua)-len(digunakan)} nama tidak sepadan. Semak PDF dan jadual tugas.")
        for kumpulan in self._indeks.values():
            if len({kunci(n).split()[0] for n in kumpulan}) != len(kumpulan):
                raise ValueError("Terdapat nama pertama dan empat digit yang sama. Semak padanan.")

    def _tag(self, nilai):
        return hmac.new(self._rahsia, nilai.encode("ascii"), hashlib.sha256).digest()

    def cari(self, digit, nama=""):
        if not isinstance(digit, str) or not re.fullmatch(r"[0-9]{4}", digit):
            return 400, {"ralat": "format"}
        if not isinstance(nama, str) or len(nama) > 100:
            return 400, {"ralat": "format"}
        calon = self._indeks.get(self._tag(digit), ())
        if len(calon) > 1:
            if not nama.strip():
                return 409, {"ralat": "nama"}
            # Pengesahan tambahan tanpa memulangkan nama calon kepada pelayar.
            calon = [s for s in calon if kunci(nama) in (kunci(s), kunci(s).split()[0])]
        if len(calon) != 1:
            return 401, {"ralat": "tiada"}
        guru = calon[0]
        if not self._pek[guru]:
            return 404, {"ralat": "kosong"}
        return 200, {"nama": guru, "kad": self._pek[guru]}
