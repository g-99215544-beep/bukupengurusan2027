"""Terbitkan pek setiap guru sebagai fail statik untuk GitHub Pages.

Guru membuka pek dengan 4 digit terakhir IC. PDF senarai IC hanya dibaca
di komputer ini; yang diterbitkan ialah fail p/<cincangan>.json, dengan
cincangan = SHA-256(garam + 4 digit). Garam baharu setiap kali diterbitkan.

    python pek/terbit.py
"""
import hashlib
import json
import secrets
import sys
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from nama import kunci  # noqa: E402
from padanan import Padanan, baca_guru, pilih_babak  # noqa: E402
from tugasan import ROOT, muat_pek  # noqa: E402

AWAM = ROOT / "pek" / "public"
FOLDER = AWAM / "p"


def cincang(garam, pin):
    return hashlib.sha256((garam + pin).encode("ascii")).hexdigest()[:20]


def terbit(baris=None):
    pek = pilih_babak(muat_pek())
    baris = list(baca_guru() if baris is None else baris)
    Padanan(pek, baris)  # semakan sedia ada: semua guru sepadan, tiada pendua nama pertama
    nama_pek = {kunci(n): n for n in pek}
    kumpulan = defaultdict(list)
    for nama, pin in baris:
        if kunci(nama) in nama_pek:
            kumpulan[pin].append(nama_pek[kunci(nama)])
    for nama, kad in pek.items():
        for k in kad:
            if not (AWAM / k["gambar"]).is_file():
                raise SystemExit(f"Gambar tiada: {k['gambar']}")

    garam = secrets.token_hex(16)
    FOLDER.mkdir(exist_ok=True)
    for f in FOLDER.glob("*.json"):
        f.unlink()
    for pin, senarai in kumpulan.items():
        data = [{"nama": n, "kad": pek[n]} for n in senarai]
        (FOLDER / f"{cincang(garam, pin)}.json").write_text(
            json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (FOLDER / "indeks.json").write_text(json.dumps({"garam": garam}), encoding="utf-8")
    print(f"{sum(map(len, kumpulan.values()))} pek diterbitkan dalam {len(kumpulan)} fail.")


if __name__ == "__main__":
    terbit()
