"""Kad berasal daripada bidang tugas tahun 2027. Tahap ditetapkan mengikut peranan."""
import csv
import io
import re
from pathlib import Path

from jawatankuasa import PASUKAN, baca_carta, gabung_ajk, sukan

ROOT = Path(__file__).resolve().parents[1]
BIDANG = {
    "GURU KELAS": "Kelas",
    "PENOLONG GURU KELAS": "Kelas",
    "PENTADBIRAN": "Pentadbiran",
    "KURIKULUM": "Kurikulum",
    "HEM": "Hal Ehwal Murid",
    "KOKU": "Kokurikulum",
    "KELAB GURU & STAF": "Kelab Guru & Staf",
}

# 1 Common, 2 Uncommon, 3 Rare, 4 Epic, 5 Legendary, 6 Mythic (Guru Besar sahaja).
# Format setiap rekod ialah (tahap, nombor ilustrasi, tajuk, ringkasan).
LEGENDA = {
    "SU KOKURIKULUM": (5, 12, "Setiausaha Kokurikulum",
        "Selaraskan takwim, penyertaan dan laporan aktiviti kokurikulum sekolah."),
    "SU HEM": (5, 11, "Setiausaha HEM",
        "Selaraskan program hal ehwal murid, mesyuarat dan tindakan susulan."),
    "SU KURIKULUM": (5, 10, "Setiausaha Kurikulum",
        "Selaraskan perancangan akademik, mesyuarat dan tindakan semua panitia."),
    "SK@S": (5, 8, "Penyelaras SK@S",
        "Selaraskan penilaian kendiri sekolah dan semak bukti bagi setiap standard."),
    "SU PIBG": (5, 52, "Setiausaha PIBG", "Urus surat, minit mesyuarat dan tindakan bersama ibu bapa serta guru."),
    "SU PENTAKSIRAN": (5, 56, "Setiausaha Pentaksiran", "Atur jadual pentaksiran dan selaraskan pengumpulan keputusan murid."),
}

# Ejaan dan singkatan yang digunakan oleh sekolah.
ALIAS = {
    "PENYELARAS SK@S": "SK@S", "SU KOKO": "SU KOKURIKULUM", "SU KOKU": "SU KOKURIKULUM",
    "SU HAL EHWAL MURID": "SU HEM", "SU MERSYUARAT GURU": "SU MESYUARAT GURU",
    "PEMBANGUNAN & PENYELENGARAAN": "PEMBANGUNAN & PENYELENGGARAAN",
    "PENYELARAS B. BERUNIFORM": "PENYELARAS BADAN BERUNIFORM",
    "PENYELARAS KELAB & PERSATUAN": "PENYELARAS KELAB/PERSATUAN",
    "PENYELARAS ICT": "ICT", "GURU DATA": "DATA",
}

PERANAN = {
    **LEGENDA,
    "SU SUKAN": (4, 13, "Setiausaha Sukan", "Rancang kejohanan dan urus penyertaan pasukan sekolah dalam pertandingan."),
    "SU JKPS": (4, 92, "Setiausaha JKPS", "Sediakan agenda dan minit mesyuarat JKPS serta pantau tindakan susulan."),
    "SU MESYUARAT GURU": (4, 49, "Setiausaha Mesyuarat Guru", "Sediakan agenda, rekod keputusan dan edarkan minit kepada guru."),
    "PENOLONG SU SUKAN": (2, 14, "Penolong SU Sukan", "Bantu setiausaha sukan mengurus jadual acara, peserta dan keputusan."),
    "PENOLONG SU PIBG": (2, 53, "Penolong SU PIBG", "Bantu urus surat, rekod mesyuarat dan aktiviti PIBG."),
    "PENOLONG BENDAHARI": (2, 51, "Penolong Bendahari", "Bantu bendahari menyemak rekod kewangan dan menyusun bukti bayaran."),
    "BENDAHARI PIBG": (4, 50, "Bendahari PIBG", "Rekod terimaan dan bayaran serta sediakan penyata kewangan PIBG."),
    "PENGERUSI": (4, 47, "Pengerusi Kelab", "Pimpin mesyuarat dan rancang aktiviti bersama guru serta staf."),
    "NAIB PENGERUSI": (3, 48, "Naib Pengerusi Kelab", "Bantu pengerusi menggerakkan program kebajikan dan aktiviti kelab."),
    "SETIAUSAHA": (3, 49, "Setiausaha Kelab", "Urus surat, minit mesyuarat dan laporan aktiviti kelab."),
    "BENDAHARI": (3, 50, "Bendahari Kelab", "Urus kutipan, bayaran dan penyata kewangan kelab."),
    "AJK": (1, 46, "Ahli Jawatankuasa", "Bantu menjayakan aktiviti dan program kebajikan guru serta staf."),
    "JPMS": (3, 4, "JPMS", "Semak maklumat sekolah dan susun rekod untuk rujukan jawatankuasa."),
    "DATA": (4, 5, "Guru Data", "Kemas kini data sekolah dan semak ketepatannya sebelum penghantaran."),
    "ICT": (4, 6, "ICT", "Selaraskan penggunaan peralatan digital dan bantu guru menangani isu teknikal."),
    "PENYELARAS IDME": (3, 7, "Penyelaras idMe", "Bantu warga sekolah mengurus akaun dan menyelesaikan masalah akses idMe."),
    "JW": (4, 55, "Jadual Waktu", "Susun jadual kelas dan agihan waktu guru supaya sesi pembelajaran berjalan lancar."),
    "PBS": (4, 57, "Pentaksiran Berasaskan Sekolah", "Selaraskan rekod pentaksiran dan pantau pelaksanaan PBS di sekolah."),
    "PSS": (3, 64, "Pusat Sumber Sekolah", "Urus bahan bacaan dan bantu murid menggunakan kemudahan pusat sumber."),
    "JPAK": (3, 4, "JPAK", "Susun maklumat aset dan bantu jawatankuasa menyemak rekod aset sekolah."),
    "ASET": (4, 74, "Pengurusan Aset", "Rekod penerimaan, pergerakan dan keadaan aset sekolah."),
    "PENOLONG ASET": (2, 74, "Penolong Aset", "Bantu mengemas kini daftar aset serta menyemak lokasi peralatan."),
    "PELUPUSAN": (2, 75, "Pelupusan Aset", "Sediakan senarai dan rekod aset yang dicadangkan untuk pelupusan."),
    "PEMBANGUNAN & PENYELENGGARAAN": (3, 73, "Pembangunan & Penyelenggaraan",
        "Kenal pasti keperluan kemudahan sekolah dan susuli laporan kerosakan."),
    "E-PREMA": (3, 5, "e-PREMA", "Urus kemas kini maklumat dan semak rekod sekolah dalam e-PREMA."),
    "PENYELARAS SEGAK & BMI": (3, 16, "Penyelaras SEGAK & BMI", "Jadualkan ujian kecergasan dan selaraskan rekod SEGAK serta BMI murid."),
    "PENYELARAS A&M": (3, 17, "Penyelaras A&M", "Atur aktiviti A&M dan kumpulkan laporan pelaksanaan program."),
    "PENYELARAS 3K": (3, 76, "Penyelaras 3K", "Gerakkan inisiatif kebersihan, kesihatan dan keselamatan sekolah."),
    "PENYELARAS JQAF": (3, 43, "Penyelaras j-QAF", "Selaraskan pelaksanaan j-QAF dan semak perkembangan pembelajaran murid."),
    "PENYELARAS PIBKS": (3, 54, "Penyelaras PIBKS", "Hubungkan sekolah dengan ibu bapa, komuniti dan pihak swasta dalam program bersama."),
    "PENYELARAS SPBT": (4, 65, "Penyelaras SPBT", "Urus agihan, rekod pinjaman dan pemulangan buku teks murid."),
    "PENYELARAS DISIPLIN & PENGAWAS": (4, 70, "Penyelaras Disiplin & Pengawas",
        "Bimbing pengawas dan selaraskan pemantauan serta rekod disiplin murid."),
    "PENOLONG PENYELARAS DISIPLIN & PENGAWAS": (2, 70, "Penolong Penyelaras Disiplin & Pengawas",
        "Bantu memantau tugasan pengawas dan mengurus rekod disiplin murid."),
    "PENYELARAS MPDCA": (3, 62, "Penyelaras MPDCA", "Selaraskan perancangan, pemantauan dan semakan kemajuan program MPDCA."),
    "MBMMBI": (2, 42, "MBMMBI", "Gerakkan aktiviti yang mengukuhkan Bahasa Melayu dan Bahasa Inggeris."),
    "PENYELARAS BANTUAN": (4, 66, "Penyelaras Bantuan", "Kenal pasti murid yang layak dan selaraskan agihan bantuan kepada mereka."),
    "PENYELARAS PPDA": (3, 86, "Penyelaras PPDa", "Rancang aktiviti pendidikan pencegahan dadah untuk warga sekolah."),
    "PENYELARAS MINGGU TRANSISI": (3, 88, "Penyelaras Minggu Transisi", "Rancang aktiviti yang membantu murid Tahun 1 menyesuaikan diri di sekolah."),
    "PENOLONG PENYELARAS MINGGU TRANSISI": (2, 89, "Penolong Penyelaras Minggu Transisi",
        "Bantu guru melaksanakan aktiviti sambutan dan penyesuaian murid Tahun 1."),
    "PENYELARAS BADAN BERUNIFORM": (4, 82, "Penyelaras Badan Beruniform",
        "Selaraskan perjumpaan, penyertaan dan pelaporan semua unit beruniform."),
    "PENYELARAS KELAB/PERSATUAN": (4, 85, "Penyelaras Kelab & Persatuan",
        "Selaraskan perjumpaan, keahlian dan rekod aktiviti kelab serta persatuan."),
    "PENYELARAS SUKAN": (3, 15, "Penyelaras Sukan", "Susun jadual latihan dan selaraskan aktiviti sukan bersama guru penasihat."),
    "GURU PENYIASAT": (2, 71, "Guru Penyiasat", "Kenal pasti punca masalah kehadiran murid dan bantu susuli kes."),
    "BANTUAN (RMT)": (3, 67, "Bantuan RMT", "Pantau agihan makanan dan rekod kehadiran penerima Rancangan Makanan Tambahan."),
    "BANTUAN (BUDIMAS)": (2, 66, "Bantuan Budimas", "Bantu urus senarai penerima dan rekod agihan bantuan Budimas."),
    "LDP": (3, 59, "Latihan Dalam Perkhidmatan", "Atur sesi latihan dan selaraskan rekod penyertaan guru."),
    "B&K": (3, 69, "Bimbingan & Kaunseling", "Bantu murid mengembangkan potensi diri melalui bimbingan dan sokongan."),
    "PLC": (2, 60, "Komuniti Pembelajaran Profesional", "Gerakkan perkongsian amalan pengajaran yang berkesan antara guru."),
    "PENYELARAS INTERVENSI TAHUN 1": (3, 90, "Penyelaras Intervensi Tahun 1",
        "Atur sokongan pembelajaran dan pantau kemajuan murid Tahun 1."),
    "PENYELARAS CICIR": (3, 72, "Penyelaras Cicir", "Kenal pasti murid berisiko tercicir dan selaraskan tindakan susulan."),
    "PENYELARAS HIP & RI": (3, 41, "Penyelaras HIP & RI", "Rancang aktiviti pengayaan bahasa dan pantau penyertaan murid."),
    "PENYELARAS PRASEKOLAH": (4, 63, "Penyelaras Prasekolah", "Selaraskan perancangan, aktiviti dan persediaan kelas prasekolah."),
    "PENYELARAS KPJ": (3, 87, "Penyelaras KPJ", "Gerakkan pendidikan pencegahan jenayah dan aktiviti kesedaran murid."),
    "PEMULIHAN KHAS": (4, 44, "Pemulihan Khas", "Bimbing murid menguasai kemahiran asas mengikut keperluan mereka."),
    "PENINGKATAN AKADEMIK": (3, 61, "Peningkatan Akademik", "Pantau kemajuan murid dan selaraskan program peningkatan akademik."),
    "PENYELARAS KBAT": (3, 45, "Penyelaras KBAT", "Bantu guru menerapkan kemahiran berfikir aras tinggi dalam pengajaran."),
    "PENYELARAS KANTIN": (3, 68, "Penyelaras Kantin", "Pantau kebersihan, mutu makanan dan perkhidmatan kantin sekolah."),
}

PANITIA = {
    "PJPK": "PJPK", "SN": "Sains", "PSV": "Pendidikan Seni Visual", "SEJ": "Sejarah",
    "RBT": "Reka Bentuk dan Teknologi", "BA": "Bahasa Arab", "MZ": "Muzik",
    "BC": "Bahasa Cina", "MT": "Matematik", "BM": "Bahasa Melayu", "PM": "Pendidikan Moral",
    "PAI": "Pendidikan Islam", "BI": "Bahasa Inggeris",
}

# Satu nombor untuk satu babak. Ketiga-tiga versi berkongsi nombor yang sama.
SENI_PANITIA = {
    "PJPK": 18, "SN": 28, "PSV": 29, "SEJ": 30, "RBT": 31, "MT": 32,
    "MZ": 33, "PAI": 34, "BC": 35, "BA": 36, "BM": 37, "BI": 38, "PM": 39,
}
SENI_KETUA = {
    "BOLA SEPAK": 3, "BOLA JARING": 19, "BOLA BALING": 20, "OLAHRAGA": 21, "RAKET": 22,
    "RUMAH MERAH": 23, "RUMAH BIRU": 24, "RUMAH KUNING": 25, "RUMAH HIJAU": 26,
    "PENGAKAP": 27, "KELAB BAHASA": 40, "KELAB KITAR SEMULA": 77,
    "KELAB TVPSS": 78, "KELAB DOKTOR MUDA": 79, "CYBER KIDS": 80, "KELAB KESENIAN": 81,
    "TUNAS PUTERI": 83, "PUTERI ISLAM": 84,
}

# Pentadbir tiada baris dalam jadual guru. Jawatan utama diambil daripada carta.
PENTADBIR = {
    "Guru Besar": (6, 9, "Guru Besar", "Pimpin pengurusan sekolah dan tetapkan hala tuju bersama warga SK Sri Aman."),
    "PK Pentadbiran": (5, 10, "PK Pentadbiran", "Selaraskan pengurusan akademik dan perjalanan pentadbiran sekolah."),
    "PK HEM": (5, 11, "PK Hal Ehwal Murid", "Pimpin pengurusan kebajikan, keselamatan dan sahsiah murid."),
    "PK Kokurikulum": (5, 12, "PK Kokurikulum", "Pimpin perancangan dan pelaksanaan sukan serta kokurikulum sekolah."),
}


def peranan(lajur, teks):
    k = re.sub(r"\s+", " ", teks.strip().upper())
    if lajur in ("GURU KELAS", "PENOLONG GURU KELAS"):
        kelas = k.title() if k != "PPKI" else k
        if lajur == "GURU KELAS":
            return 3, 1, f"Guru Kelas {kelas}", "Urus rekod, kehadiran dan kebajikan murid serta hubungan dengan ibu bapa."
        return 2, 2, f"Penolong Guru Kelas {kelas}", "Bantu guru kelas mengurus kehadiran, rekod dan kebajikan murid."
    k = re.sub(r"^(?:SETIAUSAHA|S/U|S\.U\.)\s+", "SU ", k)
    if k.startswith("JURULATIH "):
        jenis = re.sub(r"^JURULATIH (?:PASUKAN )?(?:JK )?", "", k)
        for pasukan in PASUKAN:
            if pasukan.removeprefix("JK ").upper() == jenis:
                return sukan(pasukan, "Jurulatih")
        return 4, 15, teks.title(), "Rancang latihan, bimbing pemain dan sediakan pasukan untuk pertandingan."
    if lajur == "KURIKULUM" and k == "B&K":
        return 3, 93, "Bimbingan & Kaunseling", "Bimbing murid mengenali potensi diri dan merancang pembelajaran mereka."
    k = re.sub(r"KELAB\s*/\s*PERSATUAN", "KELAB/PERSATUAN", k)
    k = ALIAS.get(k, k)
    if k in PERANAN:
        return PERANAN[k]
    if k.startswith("KP "):
        subjek = PANITIA.get(k[3:], k[3:])
        return 4, SENI_PANITIA.get(k[3:], 1), f"Ketua Panitia {subjek}", f"Pimpin perancangan pengajaran dan semak kemajuan murid dalam {subjek}."
    if re.fullmatch(r"PENYELARAS TAHUN \d", k):
        return 3, 58, k.title(), f"Selaraskan aktiviti dan keperluan semua kelas Tahun {k[-1]} bersama guru kelas."
    if k.startswith("KETUA "):
        tajuk = k.title().replace("Tvpss", "TVPSS")
        if k.startswith("KETUA RUMAH "):
            return 3, SENI_KETUA.get(k[6:], 15), tajuk, "Susun pasukan dan bimbing ahli rumah sukan semasa latihan dan kejohanan."
        if k[6:] in {"BOLA SEPAK", "BOLA JARING", "OLAHRAGA", "BOLA BALING", "RAKET"}:
            return 3, SENI_KETUA[k[6:]], tajuk, "Atur latihan dan bimbing pasukan sekolah dalam pertandingan."
        if k[6:] in {"PENGAKAP", "TUNAS PUTERI", "PUTERI ISLAM"}:
            return 3, SENI_KETUA[k[6:]], tajuk, "Bimbing ahli unit beruniform dan selaraskan perjumpaan serta latihan."
        return 3, SENI_KETUA.get(k[6:], 85), tajuk, "Pimpin perjumpaan ahli serta rancang dan rekod aktiviti sepanjang tahun."
    # Jawatan baharu masih boleh dibaca walaupun belum diberi huraian khusus.
    return 2, 4, teks, f"Tugasan dalam bidang {BIDANG[lajur]} bagi sesi persekolahan 2027."


def kad(bidang, butiran):
    tahap, seni, tajuk, ringkasan = butiran
    return dict(bidang=bidang, tahap=tahap, seni=seni, tajuk=tajuk, ringkasan=ringkasan)


def pecah_teks(teks):
    # Lindungi nama yang mengandungi "/" sebelum memisahkan tugasan dan kelas.
    teks = re.sub(r"(?i)\bKELAB\s*/\s*PERSATUAN\b", "KELAB & PERSATUAN", teks)
    teks = re.sub(r"(?i)\bS/U\b", "SU", teks)
    return [s.strip() for s in re.split(r"[/\n;]", teks) if s.strip() and s.strip() != "-"]


def pek_guru(csv_text):
    pembaca = csv.reader(io.StringIO(csv_text))
    kepala = next((r for r in pembaca if "NAMA GURU" in r), [])
    if not set(BIDANG).union({"NAMA GURU"}).issubset(kepala):
        raise ValueError("Lajur fail tugasan tidak lengkap.")
    semua = {}
    for rekod in pembaca:
        row = dict(zip(kepala, rekod))
        nama = " ".join(row.get("NAMA GURU", "").split())
        if not nama:
            continue
        if nama in semua:
            raise ValueError("Nama berulang dalam jadual tugas.")
        senarai = [kad(b, peranan(c, t)) for c, b in BIDANG.items()
                   for t in pecah_teks(row.get(c, ""))]
        pembantu = [k for k in senarai if k["seni"] == 2]
        for kedua in pembantu[1::2]:
            kedua["seni"] = 91
        semua[nama] = senarai
    return semua


def muat_pek():
    pek = pek_guru((ROOT / "sumber/tugas.csv").read_text(encoding="utf-8-sig"))
    fail = (ROOT / "ajk.js").read_text(encoding="utf-8")
    carta = baca_carta(fail)
    for jawatan, nama in carta["pentadbir"]:
        if nama and jawatan in PENTADBIR and nama not in pek:
            pek[nama] = [kad("Kepimpinan", PENTADBIR[jawatan])]
    return gabung_ajk(pek, carta)
