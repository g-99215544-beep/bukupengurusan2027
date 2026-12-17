"""Jalankan dari akar projek dengan python -m unittest discover -s pek/test -v."""
import collections
import contextlib
import http.client
import json
import os
import re
import sys
import threading
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from padanan import PDF_ASAL, Padanan, baca_guru, kunci, pilih_babak
from pelayan import AWAM, Had, pelayan
from tugasan import LEGENDA, ROOT, muat_pek, pecah_teks, peranan
from jawatankuasa import PASUKAN, baca_carta, gabung_ajk, lantikan, peranan_jk, unit, SEPADAN, laras_tahap

SUMBER = Path(os.environ.get("SKSA_PDF", PDF_ASAL))


class Peranan(unittest.TestCase):
    def test_pemberatan(self):
        for t in ("SU KOKO", "SU KOKU", "SU KOKURIKULUM", "Setiausaha Kokurikulum",
                  "SU HEM", "SU Hal Ehwal Murid", "SU KURIKULUM", "Setiausaha Kurikulum",
                  "Penyelaras SK@S", "SK@S"):
            self.assertEqual(peranan("PENTADBIRAN", t)[0], 5)
        for t in ("PENOLONG SU SUKAN", "KP SN", "AJK", "PENYELARAS TAHUN 4"):
            self.assertLess(peranan("KURIKULUM", t)[0], 5)
        self.assertEqual(peranan("KOKU", "JURULATIH BOLA SEPAK")[1:3], (3, "Jurulatih Bola Sepak"))
        self.assertEqual(peranan("KOKU", "KETUA BOLA SEPAK")[1], 3)
        self.assertEqual(peranan("PENOLONG GURU KELAS", "2 BESTARI")[1], 2)

    def test_pemisahan(self):
        self.assertEqual(len(pecah_teks("PENYELARAS KELAB/PERSATUAN")), 1)
        self.assertEqual(pecah_teks(" 3 BESTARI /    6 CEMERLANG"), ["3 BESTARI","6 CEMERLANG"])
        self.assertEqual(pecah_teks("JPMS / DATA / SK@S / ICT"), ["JPMS", "DATA", "SK@S", "ICT"])
        self.assertEqual(pecah_teks(" - "), [])


class Carta(unittest.TestCase):
    def test_setiap_ajk_dalam_satu_kad(self):
        carta = baca_carta((ROOT / "ajk.js").read_text(encoding="utf-8"))
        staf = {kunci(n) for n, _ in carta["staf"]}
        semua = list(lantikan(carta))
        self.assertEqual(len(semua), 407)
        dijangka = collections.Counter((kunci(n), b, j, p) for b,j,p,n in semua if kunci(n) not in staf)
        pek = muat_pek()
        sebenar = collections.Counter()
        gabung = jurulatih = 0
        for n, kad in pek.items():
            self.assertNotIn(kunci(n), staf)
            self.assertEqual(len(set(k["seni"] for k in kad)), len(kad))
            for k in kad:
                if "ajk" not in k:
                    continue
                a = k["ajk"]
                sebenar[kunci(n), a["bidang"], a["jk"], a["jawatan"]] += 1
                if k.get("utama"):
                    gabung += 1
                if a["jawatan"] == "Jurulatih":
                    jurulatih += 1
                    self.assertEqual(k["tahap"], 4)
                    self.assertTrue(k["tajuk"].startswith("Jurulatih "))
        # Lantikan yang tiada kad sendiri mesti bertindih dengan kad lain guru itu (unit sama).
        self.assertFalse(sebenar - dijangka)
        guru = {kunci(n): n for n in pek}
        for (g, b, j, p), bil in (dijangka - sebenar).items():
            tajuk = peranan_jk(b, j, p)[2]
            self.assertIn(unit(SEPADAN.get(tajuk, tajuk)), {unit(k["tajuk"]) for k in pek[guru[g]]}, (g, j, p))
        self.assertEqual(sum(map(len, pek.values())), 467)
        self.assertEqual(len(pek), 42)

    def test_jurulatih(self):
        for pasukan in PASUKAN:
            self.assertEqual(peranan_jk("kokurikulum", pasukan, "Jurulatih")[0], 4)
            self.assertEqual(peranan("KOKU", "JURULATIH PASUKAN " + pasukan)[0], 4)
        self.assertEqual(peranan("KOKU", "KETUA BOLA SEPAK")[0], 3)
        self.assertEqual(peranan_jk("kokurikulum", "JK Bola Sepak", "Ahli")[0], 1)

    def test_ahli_berbeza_peranan_dan_pendua(self):
        carta = {"jk":{"kokurikulum":[{"nama":"JK Catur", "ahli":[
            ["Ahli", ["GURU AINA", "GURU AINA"]],
            ["Jurulatih", ["GURU AINA"]], ["Pengurus", ["GURU AINA"]]]}]}}
        pek = gabung_ajk({"GURU AINA":[]}, carta)
        self.assertEqual([(k["tajuk"], k["tahap"]) for k in pek["GURU AINA"]],
                         [("Pengurus Catur",3), ("Jurulatih Catur",4)])
        with self.assertRaises(ValueError):
            gabung_ajk({"GURU LAIN":[]}, carta)


    def test_pembantu_su_dan_ketua_unit(self):
        kad=lambda t,h,b="Kokurikulum":dict(tajuk=t,tahap=h,bidang=b)
        pek=laras_tahap({"a":[kad("Setiausaha Kokurikulum",5),kad("Setiausaha Pentaksiran",5,"Kurikulum")],
            "b":[kad("Penolong Setiausaha Kokurikulum 2",2),kad("Naib Setiausaha Peperiksaan",2,"Kurikulum")],
            "c":[kad("Ketua Kelab Bahasa",3),kad("Ketua Panitia Sains",4,"Kurikulum"),kad("Naib Setiausaha Lain",2,"Kurikulum")]})
        self.assertEqual([k["tahap"] for k in pek["b"]],[4,4])
        self.assertEqual([k["tahap"] for k in pek["c"]],[4,5,2])


class Kod(unittest.TestCase):
    def setUp(self):
        self.p = Padanan({"SATU": [1], "DUA": [2], "TIGA": [3]},
                         [("SATU", "0012"), ("DUA", "0000"), ("TIGA", "0000")])

    def test_kod(self):
        self.assertEqual(self.p.cari("0012"), (200, {"nama":"SATU","kad":[1]}))
        for digit in (12, True, None, "12", "12345", "１２３４", "12a4", "12 3", ["0000"]):
            self.assertEqual(self.p.cari(digit)[0],400)
        self.assertEqual(self.p.cari("9999"), (401, {"ralat":"tiada"}))

    def test_bertindih(self):
        self.assertEqual(self.p.cari("0000"), (409, {"ralat":"nama"}))
        self.assertEqual(self.p.cari("0000", "satu")[0],401)
        self.assertEqual(self.p.cari("0000", " dua ")[1]["kad"],[2])
        self.assertEqual(self.p.cari("0000", "Tiga")[1]["kad"],[3])

    def test_had(self):
        had=Had()
        for _ in range(15):
            self.assertEqual(had.semak(self.p,"0012","")[0], 200)
        for _ in range(8):
            self.assertEqual(had.semak(self.p,"9999","")[0], 401)
        self.assertEqual(had.semak(self.p,"9999","")[0], 429)

    def test_hanya_laluan_awam(self):
        with pelayan(self.p, 0) as server:
            t=threading.Thread(target=server.serve_forever,daemon=True)
            t.start()
            try:
                def dapat(kaedah, alamat, badan=None, **header):
                    with contextlib.closing(http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=5)) as c:
                        c.request(kaedah, alamat, badan, headers={"Content-Type":"application/json", **header})
                        r=c.getresponse()
                        return r.status, r.headers, r.read()
                self.assertEqual(server.server_address[0],"127.0.0.1")
                for path in ("/sumber/tugas.csv", "/pek/padanan.py", "/pek/../sumber/", "/.git/config"):
                    self.assertEqual(dapat("GET",path)[0], 404)
                self.assertEqual(dapat("GET","/api/pek")[0],405)
                self.assertEqual(dapat("GET","/pek/",Host="luar.invalid")[0],403)
                self.assertEqual(dapat("POST","/api/pek","{}", Origin="http://luar.invalid")[0],403)
                self.assertEqual(dapat("POST","/api/pek",'{}')[0],400)
                self.assertEqual(dapat("POST","/api/pek",'[')[0],400)
                status, headers, isi=dapat("POST","/api/pek",'{"digit":"0012"}')
                self.assertEqual(status, 200)
                self.assertIn("no-store", headers["Cache-Control"])
                self.assertEqual(json.loads(isi),{"nama":"SATU","kad":[1]})
            finally:
                server.shutdown()
                t.join(3)


@unittest.skipUnless(SUMBER.is_file(), "Ujian setempat memerlukan PDF guru.")
class SenaraiSekolah(unittest.TestCase):
    def test_padanan_skrin_dan_seni(self):
        senarai=pilih_babak(muat_pek())
        guru=list(baca_guru(SUMBER))
        padanan=Padanan(senarai, guru)
        self.assertEqual(len(guru),len(senarai))
        self.assertEqual(len(guru),42)
        self.assertEqual(sum(len(a) for a in senarai.values()),467)
        self.assertEqual(len(set(d for _,d in guru)), 41)
        self.assertEqual(sum(d.startswith("0") for _,d in guru), 4)
        ilustrasi=collections.Counter()
        legenda=set()
        for nama,digit in guru:
            status,hasil=padanan.cari(digit)
            if status==409:
                status,hasil=padanan.cari(digit,nama.split()[0])
            self.assertEqual(status,200)
            self.assertTrue(kunci(nama)==kunci(hasil["nama"]))
            self.assertEqual(set(hasil),{"nama","kad"})
            kad=hasil["kad"]
            self.assertTrue(kad)
            self.assertEqual(len(kad),len({k["gambar"] for k in kad}))
            # Susunan paparan dikocok secara berasingan untuk setiap pembukaan.
            # Potret kartun pentadbir (k-) dikecualikan daripada versi l/p/r.
            versi={k["gambar"].split("/")[-1][0] for k in kad}-{"k"}
            potret=[k["tajuk"] for k in kad if "/k-" in k["gambar"]]
            self.assertTrue(set(potret)<={"Guru Besar","PK Pentadbiran","PK Hal Ehwal Murid","PK Kokurikulum"})
            self.assertEqual(len(versi),1)
            ilustrasi.update(versi)
            for k in kad:
                self.assertIn(k["tahap"],range(1,7))
                self.assertEqual(k["tahap"]==6, k["tajuk"]=="Guru Besar")
                self.assertTrue(k["tajuk"] and k["ringkasan"])
                self.assertNotIn("Tugasan dalam bidang",k["ringkasan"])
                self.assertRegex(k["gambar"],r"^seni/babak/[lprk]-\d{2,3}\.webp$")
                self.assertTrue((AWAM/k["gambar"]).is_file(), k["gambar"])
                if k["tahap"]==5 and k["bidang"]!="Kepimpinan":
                    legenda.add(k["tajuk"])
            if "SUFIAN" in nama:
                self.assertEqual(len(kad),16)
                self.assertEqual(sum("ajk" in k for k in kad), 10)
                self.assertCountEqual([Path(k["gambar"]).stem for k in kad if "ajk" not in k],
                                 ["l-02", "l-04", "l-07", "l-05", "l-06", "l-08"])
                self.assertIn(("AJK Panitia PJK", 1), [(k["tajuk"], k["tahap"]) for k in kad])
                self.assertEqual({(k["tajuk"], k["tahap"]) for k in kad if k["tajuk"].startswith("Jurulatih")},
                                 {("Jurulatih Bola Baling (P)", 4), ("Jurulatih Bola Baling", 4),
                                  ("Jurulatih Catur", 4)})
                self.assertIn(("Penyelaras SK@S", 5), [(k["tajuk"], k["tahap"]) for k in kad])
        self.assertEqual(legenda,{r[2] for r in LEGENDA.values()}
                         | {"Setiausaha PBS/PBD"}
                         | {t for t in legenda if t.startswith("Ketua Panitia ")})
        self.assertGreaterEqual(sum(t.startswith("Ketua Panitia ") for t in legenda),12)
        self.assertEqual(dict(ilustrasi),{"p":20, "r":8, "l":14})

    def test_tiga_versi(self):
        for i in range(1,256):
            for v in "lpr":
                f=AWAM / "seni" / "babak" / f"{v}-{i:02}.webp"
                self.assertTrue(f.exists(),f.name)
                self.assertGreater(f.stat().st_size,8000)
                self.assertEqual(f.read_bytes()[8:12],b"WEBP")


if __name__ == "__main__":
    unittest.main()


class Terbit(unittest.TestCase):
    def test_pek_ikut_cincangan_pin(self):
        import tempfile
        import terbit
        baris = list(baca_guru(SUMBER))
        with tempfile.TemporaryDirectory() as d:
            asal = terbit.FOLDER
            terbit.FOLDER = Path(d)
            try:
                with contextlib.redirect_stdout(None):
                    terbit.terbit(baris)
                garam = json.loads((terbit.FOLDER / "indeks.json").read_text())["garam"]
                fail = {f.stem: json.loads(f.read_text(encoding="utf-8"))
                        for f in terbit.FOLDER.glob("*.json") if f.stem != "indeks"}
                self.assertEqual(len(fail), 41)
                self.assertEqual(sum(map(len, fail.values())), 42)
                for nama, pin in baris:
                    isi = fail.get(terbit.cincang(garam, pin))
                    if isi is None:
                        continue
                    self.assertIn(kunci(nama), {kunci(c["nama"]) for c in isi})
                    self.assertNotIn(pin, json.dumps(isi))
                self.assertEqual(sum(1 for c in fail.values() if len(c) > 1), 1)
            finally:
                terbit.FOLDER = asal
