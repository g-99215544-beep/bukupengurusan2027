"""Terbitkan pek setiap guru sebagai fail statik untuk GitHub Pages.

Tiada nombor IC digunakan. Setiap guru mendapat kod rawak yang kekal
(disimpan dalam sumber/kod-pek.json, tidak di-commit), dan pek dibuka
melalui pautan peribadi .../pek/public/?k=<kod>.

    python pek/terbit.py            # terbit semula semua pek
    python pek/terbit.py --baharu "NAMA GURU"   # tukar kod seorang guru (pautan lama mati)
"""
import argparse
import csv
import json
import re
import secrets
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from padanan import pilih_babak  # noqa: E402
from tugasan import ROOT, muat_pek  # noqa: E402

AWAM = ROOT / "pek" / "public"
FOLDER = AWAM / "p"
KOD = ROOT / "sumber" / "kod-pek.json"
SENARAI = ROOT / "sumber" / "pautan-pek.csv"
LAMAN = "https://g-99215544-beep.github.io/bukupengurusan2027/pek/public/"
HURUF = "abcdefghjkmnpqrstuvwxyz23456789"  # tanpa huruf yang mudah keliru (i, l, o, 0, 1)
CORAK = re.compile(rf"[{HURUF}]{{12}}")


def kod_baharu(guna):
    while True:
        k = "".join(secrets.choice(HURUF) for _ in range(12))  # ~59 bit, mustahil diteka
        if k not in guna:
            return k


def terbit(baharu=()):
    pek = pilih_babak(muat_pek())
    kod = json.loads(KOD.read_text(encoding="utf-8")) if KOD.exists() else {}
    for nama in baharu:
        if nama not in pek:
            raise SystemExit(f"Tiada guru bernama {nama!r}.")
        kod.pop(nama, None)
    kod = {n: k for n, k in kod.items() if n in pek}
    for nama in pek:
        if nama not in kod:
            kod[nama] = kod_baharu(set(kod.values()))
    assert all(CORAK.fullmatch(k) for k in kod.values())
    for nama, kad in pek.items():
        if not kad:
            raise SystemExit(f"Pek {nama} kosong.")
        for k in kad:
            if not (AWAM / k["gambar"]).is_file():
                raise SystemExit(f"Gambar tiada: {k['gambar']}")

    FOLDER.mkdir(exist_ok=True)
    sah = {k + ".json" for k in kod.values()}
    for f in FOLDER.glob("*.json"):
        if f.name not in sah:
            f.unlink()  # pautan lama yang telah ditukar tidak lagi berfungsi
    for nama, k in kod.items():
        (FOLDER / f"{k}.json").write_text(
            json.dumps({"nama": nama, "kad": pek[nama]}, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8")

    KOD.write_text(json.dumps(kod, ensure_ascii=False, indent=1), encoding="utf-8")
    with SENARAI.open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["Nama guru", "Pautan pek"])
        for nama in sorted(kod):
            w.writerow([nama, f"{LAMAN}?k={kod[nama]}"])
    print(f"{len(kod)} pek diterbitkan. Senarai pautan: {SENARAI}")


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--baharu", action="append", default=[], metavar="NAMA")
    terbit(p.parse_args().baharu)
