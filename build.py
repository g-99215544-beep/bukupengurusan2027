# Jana data.js dari fail sumber/*.docx. Jalankan: python build.py
import json, re, docx
from pathlib import Path

ROOT = Path(__file__).parent
SRC = ROOT / "sumber"

# Bahagian umum (tak bergantung sekolah) yang diambil dari buku sampel.
AMBIL = ["RUKUN NEGARA", "FALSAFAH PENDIDIKAN NEGARA", "MISI DAN VISI KPM", "NILAI KEGURUAN",
         "IKRAR PERKHIDMATAN AWAM", "PROSEDUR KERJA GURU KELAS", "SENARAI TUGAS GURU BERTUGAS",
         "KESALAHAN DAN HUKUMAN"]


def kandungan():
    d = docx.Document(SRC / "_KEMASKINI_BUKU_PENGURUSAN_SEKOLAH_SELARAS_PULAU_PINANG_1.docx")
    W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
    MC = "{http://schemas.openxmlformats.org/markup-compatibility/2006}"
    satu = lambda el: re.sub(r"\s+", " ", "".join(t.text or "" for t in el.iter(W + "t"))).strip()

    def teks(el):  # perenggan daun sahaja, dipisah baris baru (kotak teks ada perenggan bersarang)
        daun = [p for p in el.iter(W + "p") if not any(True for q in p.iter(W + "p") if q is not p)
                and not any(True for _ in p.iterancestors(MC + "Fallback"))]  # Fallback = salinan pendua
        return "\n".join(s for s in map(satu, daun) if s)
    out, cur, seen = [], None, set()
    # Lalu semua elemen body ikut susunan: perenggan, jadual dan kotak teks sekali.
    for el in d.element.body:
        if el.tag == W + "p":
            style = el.find(f"{W}pPr/{W}pStyle")
            t = teks(el)
            if style is not None and style.get(W + "val", "").startswith("Heading"):
                key = re.sub(r"\s+", " ", t)
                cur = None
                if key in AMBIL and key not in seen:
                    seen.add(key)
                    cur = {"tajuk": key.title().replace("Kpm", "KPM"), "isi": []}
                    out.append(cur)
            elif cur and t:
                cur["isi"].append(t)
        elif el.tag == W + "tbl" and cur:
            for tr in el.iter(W + "tr"):
                sel = [teks(tc) for tc in tr.iter(W + "tc")]
                baris = " | ".join(dict.fromkeys(s for s in sel if s))  # buang sel bercantum berulang
                if baris: cur["isi"].append(baris)
    return out


def guru_subjek():
    d = docx.Document(SRC / "GURU DAN SUBJEK 2027 - JADUAL B (KEMASKINI 14.12.2026).docx")
    out = []
    for row in d.tables[0].rows:
        c = [x.text.strip() for x in row.cells]
        for half in (c[:6], c[7:13]):
            if len(half) == 6 and half[1] and half[5].isdigit():
                out.append({"nama": half[1], "subjek": [s for s in half[2:5] if s], "waktu": int(half[5])})
    return out


SUSUNAN_PERANAN = ["pengerusi", "timbalan_pengerusi", "naib_pengerusi", "penolong_kanan", "ketua", "setiausaha",
                   "penyelaras", "penolong_setiausaha", "bendahari", "ahli"]


def ajk():
    """Tukar JK 2026 (Firebase seed buku lama) kepada ajk.js yang boleh diedit tangan."""
    d = json.loads((SRC / "data-seed-2026.json").read_text(encoding="utf-8"))
    nama = {k: v["nama"] for k, v in d["guru"].items()}
    jawatan = {v["jawatan"]: v["nama"] for v in d["guru"].values() if v.get("aktif", True)}
    out = {"pentadbir": [[j, jawatan.get(j, "")] for j in ["Guru Besar", "PK Pentadbiran", "PK HEM", "PK Kokurikulum"]],
           "jk": {k: [] for k in ["pentadbiran", "kurikulum", "hem", "kokurikulum"]}}
    induk = ["pengurusan", "pentadbiran", "kurikulum", "hem", "kokurikulum"]  # JK induk di atas, lain ikut abjad
    for jid, j in sorted(d["jawatankuasa"].items(), key=lambda x: (x[0] not in induk, induk.index(x[0]) if x[0] in induk else 0, x[1]["nama"])):
        # Langkau JK palsu: senarai guru ikut subjek (m/s 9) dan guru kelas (m/s 49) - sudah ada dalam tab Guru.
        # id kelas: "1_bestari", "2b", "3c" (bukan "3k_bencana" / "1m1s")
        if jid.startswith(("guru_", "pra_")) or re.match(r"^\d(_|[a-z]$)", jid) or j.get("halaman") in ([9], [49]):
            continue
        peranan = sorted(j["peranan"].items(), key=lambda p: next(
            (i for i, s in enumerate(SUSUNAN_PERANAN) if p[0].startswith(s)), len(SUSUNAN_PERANAN)))
        ahli = [[p.get("label") or "Ahli", [nama.get(g, g) for g in p["guru"]]] for _, p in peranan if p["guru"]]
        if ahli:
            out["jk"][j["kategori"]].append({"nama": j["nama"], "ahli": ahli})
    return out


AJK_JS = ROOT / "ajk.js"
if not AJK_JS.exists():  # sekali sahaja: selepas ini ajk.js diedit tangan, jangan tulis ganti
    a = ajk()
    AJK_JS.write_text("// Jawatankuasa 2027 - asal dari data 2026, EDIT di sini. Format: { nama, ahli: [[peranan, [nama guru...]]] }\n"
                      "window.AJK=" + json.dumps(a, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
    print(sum(map(len, a["jk"].values())), "JK ditulis ke ajk.js")

data = {"kandungan": kandungan(), "guruSubjek": guru_subjek()}
assert data["kandungan"] and data["guruSubjek"], "ekstrak kosong - semak fail sumber"
(ROOT / "data.js").write_text("window.DATA=" + json.dumps(data, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
print(len(data["kandungan"]), "bahagian,", len(data["guruSubjek"]), "guru")
