"""Tukarkan setiap pelantikan Carta & AJK kepada kad mengikut bidang dan peranan.

Kunci sebenar daripada ajk.js disimpan dalam kad. Hanya padanan jawatan yang
sama digabungkan dengan tugas utama. Jangan padan berdasarkan nombor baris.
"""
import json
import re

from nama import kunci

BIDANG_JK = {
    "pentadbiran": "Pentadbiran", "kurikulum": "Kurikulum",
    "hem": "Hal Ehwal Murid", "kokurikulum": "Kokurikulum",
}

# Format setiap baris ialah nombor babak, nama pada kad, dan skop khusus.
URUS = {
    "JK Pengurusan": (178, "Pengurusan", "hala tuju dan keutamaan sekolah"),
    "Pentadbiran": (179, "Pentadbiran", "urusan harian pentadbiran sekolah"),
    "Aset JKPAK": (166, "Aset JKPAK", "inventori dan keadaan aset sekolah"),
    "BKGS": (168, "BKGS", "program kebajikan guru dan staf"),
    "HRMIS": (169, "HRMIS", "kemas kini maklumat perkhidmatan warga sekolah"),
    "JK ICT": (95, "ICT", "persediaan alat digital dan sokongan teknikal di bilik darjah"),
    "JK ICT Sekolah": (96, "ICT Sekolah", "rangkaian, capaian Internet dan kemudahan ICT sekolah"),
    "JK JKPAK/Aset": (74, "JKPAK/Aset", "pendaftaran dan pemeriksaan aset sekolah"),
    "JK JPMS/Data": (97, "JPMS/Data", "pengumpulan data dan semakan bersama ahli JPMS"),
    "JK Keceriaan Fizikal": (164, "Keceriaan Fizikal", "susun atur, hiasan dan keceriaan kawasan sekolah"),
    "JK Mesyuarat Guru": (183, "Mesyuarat Guru", "persediaan bilik, kehadiran dan bahan mesyuarat guru"),
    "JK Multimedia & Dashboard": (165, "Multimedia & Dashboard", "bahan multimedia dan paparan maklumat sekolah"),
    "JK PBPPP/Prestasi": (170, "PBPPP/Prestasi", "semakan bukti dan rekod penilaian prestasi"),
    "JK PDCA/ICU": (171, "PDCA/ICU", "pemantauan dan penambahbaikan program sekolah"),
    "JK Pemantau PKK & KBK": (172, "Pemantauan PKK & KBK", "pemantauan kebersihan dan mutu khidmat kontraktor"),
    "JK Pembangunan & Penyelenggaraan": (73, "Pembangunan & Penyelenggaraan", "laporan kerosakan dan semakan kerja pembaikan"),
    "JK Pusat Sumber Sekolah": (185, "Pusat Sumber Sekolah", "susunan bahan, pinjaman dan pemulangan buku"),
    "JK SKPMg2": (98, "SKPMg2", "semakan standard kualiti dan bukti penilaian sekolah"),
    "JK Sumber Manusia/LDP": (173, "Sumber Manusia & LDP", "latihan dan rekod pembangunan profesional warga sekolah"),
    "JK Tatatertib": (175, "Tatatertib", "semakan dan tindakan susulan kes tatatertib secara sulit"),
    "JPKAS": (176, "JPKAS", "bahan mesyuarat, rekod dan tindakan susulan JPKAS"),
    "Pelupusan JKPAK": (75, "Pelupusan JKPAK", "rekod dan semakan aset yang dicadangkan untuk pelupusan"),
    "Penolong Asset / Pelupusan": (166, "Aset & Pelupusan", "pemeriksaan inventori dan dokumen pelupusan aset"),
    "TS25": (177, "TS25", "aktiviti transformasi sekolah dan perkongsian amalan baik"),
    # Pentadbiran 2027 (fail PK1 Cg Muhaizam, 27.12.2026)
    "JK SK@S": (98, "SK@S", "semakan standard kualiti dan bukti penilaian SK@S sekolah"),
    "JK Pengurusan Bencana": (221, "Pengurusan Bencana", "kesiapsiagaan, pencegahan dan tindakan kecemasan bencana sekolah"),
    "Prasekolah": (197, "Prasekolah", "aktiviti dan keperluan murid prasekolah"),
    "JK PPKI": (196, "PPKI", "perancangan aktiviti dan pembelajaran murid PPKI"),
    "JK PIBG": (52, "PIBG", "urusan mesyuarat, surat-menyurat dan program PIBG"),
    "JK Bilik-Bilik Khas": (150, "Bilik-Bilik Khas", "penyelarasan penggunaan, keceriaan dan keselamatan semua bilik khas"),
}

# Tempat khusus mempunyai ilustrasi sendiri walaupun guru yang sama menjaga beberapa bilik.
BILIK = {
    "JK Bilik Bahasa Cina": (148, "Bilik Bahasa Cina", "bahan tulisan dan bacaan"),
    "JK Bilik Digital Studio": (149, "Studio Digital", "kamera, lampu dan peralatan rakaman"),
    "JK Bilik Gerakan": (150, "Bilik Gerakan", "carta dan paparan maklumat"),
    "JK Bilik Guru": (151, "Bilik Guru", "ruang kerja dan kemudahan guru"),
    "JK Bilik Kaunseling": (152, "Bilik Kaunseling", "ruang sesi dan bahan bimbingan"),
    "JK Bilik Makmal Komputer": (94, "Makmal Komputer", "komputer dan jadual penggunaan makmal"),
    "JK Bilik Makmal Sains": (153, "Makmal Sains", "alat eksperimen dan bahan pembelajaran"),
    "JK Bilik Mesyuarat": (154, "Bilik Mesyuarat", "tempahan bilik dan alat mesyuarat"),
    "JK Bilik Muzik": (155, "Bilik Muzik", "alat muzik dan bahan latihan"),
    "JK Bilik PSV": (156, "Bilik PSV", "bahan seni dan ruang pameran"),
    "JK Bilik Pemulihan": (157, "Bilik Pemulihan", "alat bantu mengajar dan bahan bacaan"),
    "JK Bilik Pentaksiran": (158, "Bilik Pentaksiran", "simpanan selamat bahan pentaksiran"),
    "JK Bilik RBT": (159, "Bilik RBT", "alat dan bahan projek murid"),
    "JK Dewan Aman": (160, "Dewan Aman", "tempahan, kerusi dan kelengkapan pentas"),
    "JK Stor PJK": (161, "Stor PJK", "pinjaman dan pemulangan alatan sukan"),
    "JK Surau": (162, "Surau", "kebersihan dan kelengkapan surau sekolah"),
    "JK Bilik j-QAF": (194, "Bilik j-QAF", "bahan bacaan, al-Quran dan kemudahan bilik j-QAF"),
    "JK Dewan Maker Lab": (159, "Dewan Maker Lab", "peralatan reka cipta dan ruang aktiviti Maker Lab"),
    "JK Bilik KSSR": (158, "Bilik KSSR", "bahan rujukan dan kelengkapan bilik KSSR"),
}

AKADEMIK = {
    "JK Kurikulum": (218, "Kurikulum", "perancangan akademik semua panitia"),
    "AJK NILAM": (184, "NILAM", "rekod bacaan dan galakan membaca"),
    "AJK PSS": (185, "PSS", "penggunaan dan penjagaan bahan pusat sumber"),
    "E-RPH": (182, "e-RPH", "pengumpulan rancangan pengajaran harian secara digital"),
    "ICT Kurikulum": (99, "ICT Kurikulum", "penggunaan teknologi dalam pengajaran dan pembelajaran"),
    "Intervensi Tahun 1 (BI)": (186, "Intervensi Tahun 1 (BI)", "bimbingan asas Bahasa Inggeris murid Tahun 1"),
    "Intervensi Tahun 1 (MT)": (187, "Intervensi Tahun 1 (MT)", "intervensi asas Matematik murid Tahun 1"),
    "JK HIP": (188, "HIP", "aktiviti Bahasa Inggeris dalam dan luar kelas"),
    "JK Intervensi Tahun 1": (189, "Intervensi Tahun 1", "sokongan pembelajaran awal murid Tahun 1"),
    "JK MBMMBI": (190, "MBMMBI", "program Bahasa Melayu dan Bahasa Inggeris"),
    "JK PBS/PBD": (191, "PBS/PBD", "pengumpulan dan semakan bukti pentaksiran murid"),
    "JK PLC": (192, "PLC", "sesi perkongsian dan pemerhatian pengajaran guru"),
    "JK PSS": (185, "PSS", "aktiviti pusat sumber dan pengurusan bahan bacaan"),
    "JK Peperiksaan": (193, "Peperiksaan", "penyediaan bilik, kertas soalan dan perjalanan peperiksaan"),
    "JK j-QAF": (194, "j-QAF", "aktiviti pembelajaran dan rekod kemajuan j-QAF"),
    "Jadual Waktu": (195, "Jadual Waktu", "penyusunan dan semakan jadual waktu kelas"),
    "KBAT": (45, "KBAT", "penerapan kemahiran berfikir aras tinggi di bilik darjah"),
    "NILAM": (184, "NILAM", "catatan bacaan dan aktiviti galakan membaca"),
    "Pemulihan Khas": (196, "Pemulihan Khas", "bahan pembelajaran dan sokongan murid pemulihan"),
    "Penilaian & Peperiksaan": (56, "Penilaian & Peperiksaan", "jadual dan pelaporan keputusan peperiksaan"),
    "Prasekolah": (197, "Prasekolah", "aktiviti dan keperluan murid prasekolah"),
    "Program Peningkatan Akademik": (198, "Peningkatan Akademik", "program dan semakan kemajuan akademik murid"),
    "SU BA": (242, "SU Bahasa Arab", "bahan dan rekod aktiviti Bahasa Arab"),
    "SU PSV": (29, "SU PSV", "bahan dan rekod aktiviti Pendidikan Seni Visual"),
    # Kurikulum 2027 (fail PK1 Cg Muhaizam, 27.12.2026)
    "JK Pentaksiran": (56, "Pentaksiran", "jadual, pengurusan dan pelaporan pentaksiran sekolah"),
    "JK DELIMa 3.0": (99, "DELIMa 3.0", "akaun pengguna, peranti dan penggunaan platform DELIMa 3.0"),
    "JK MPDCA": (62, "MPDCA", "perancangan dan pelaksanaan kelas MPDCA"),
    "JK Program Transisi Tahun 1": (88, "Program Transisi Tahun 1", "perancangan dan pelaksanaan program transisi murid Tahun 1"),
    "JK SEGAK & BMI": (16, "SEGAK & BMI", "ujian kecergasan dan perekodan skor SEGAK serta BMI murid"),
}

# Nama pendek di carta, nama subjek, babak ketua, setiausaha dan ahli.
PANITIA_JK = {
    "Panitia B. Arab": ("Bahasa Arab", 36, 206, 36),
    "Panitia B. Cina": ("Bahasa Cina", 35, 207, 35),
    "Panitia B. Inggeris": ("Bahasa Inggeris", 38, 208, 200),
    "Panitia B. Melayu": ("Bahasa Melayu", 37, 209, 199),
    "Panitia Matematik": ("Matematik", 32, 100, 201),
    "Panitia Muzik": ("Muzik", 33, 210, 33),
    "Panitia P. Islam": ("Pendidikan Islam", 34, 211, 34),
    "Panitia P. Moral": ("Pendidikan Moral", 39, 212, 202),
    "Panitia PJK": ("PJK", 18, 213, 101),
    "Panitia PSV": ("Pendidikan Seni Visual", 29, 214, 203),
    "Panitia RBT": ("Reka Bentuk dan Teknologi", 31, 215, 31),
    "Panitia Sains": ("Sains", 28, 216, 204),
    "Panitia Sejarah": ("Sejarah", 30, 217, 205),
}

MURID = {
    "JK HEM": (219, "HEM", "program kebajikan dan pembangunan sahsiah murid"),
    "JK 3K/Bencana": (221, "3K & Bencana", "kesihatan, kebersihan, keselamatan dan latihan kecemasan"),
    "JK Bantuan & Kebajikan": (222, "Bantuan & Kebajikan", "semakan penerima dan agihan bantuan murid"),
    "JK Bantuan & Kebajikan (BUDIMAS)": (223, "Bantuan Budimas", "agihan makanan dan rekod penerima Budimas"),
    "JK Bantuan & Kebajikan (RMT)": (67, "Bantuan RMT", "agihan makanan dan kehadiran penerima RMT"),
    "JK Bimbingan & Kaunseling": (69, "Bimbingan & Kaunseling", "sesi bimbingan dan sokongan perkembangan diri murid"),
    "JK Disiplin": (224, "Disiplin", "pemantauan disiplin dan bimbingan sahsiah murid"),
    "JK KPJ": (225, "KPJ", "aktiviti kesedaran dan pencegahan jenayah"),
    "JK Kantin": (226, "Kantin", "pemantauan kebersihan dan perkhidmatan kantin"),
    "JK MOEIS": (102, "MOEIS", "semakan dan kemas kini maklumat murid dalam sistem MOEIS"),
    "JK Murid Cicir": (227, "Murid Cicir", "pengesanan dan sokongan murid berisiko tercicir"),
    "JK PIBKS": (228, "PIBKS", "kerjasama ibu bapa, komuniti dan pihak swasta"),
    "JK PPDa": (229, "PPDa", "program gaya hidup sihat dan pendidikan pencegahan dadah"),
    "JK Pengawas & Disiplin": (230, "Pengawas & Disiplin", "latihan pengawas dan pemantauan disiplin murid"),
    "JK SPBT": (231, "SPBT", "agihan, semakan dan pemulangan buku teks pinjaman"),
    # HEM 2027 (fail Cg Sharimah)
    "JK Induk HEM": (219, "HEM", "program kebajikan dan pembangunan sahsiah murid"),
    "JK Disiplin Murid": (224, "Disiplin Murid", "pemantauan disiplin, pengawas dan siasatan kes murid"),
    "JK Bantuan & Kebajikan / PIBKS": (222, "Bantuan & Kebajikan", "agihan bantuan, RMT, BUDIMAS dan kerjasama PIBKS"),
    "JK 3K": (221, "3K", "keselamatan, kesihatan, kebersihan dan keceriaan sekolah"),
}

KOKU = {
    "JK Kokurikulum": (220, "Kokurikulum", "aktiviti sukan, kelab dan unit beruniform"),
    "1M1S": (119, "1 Murid 1 Sukan", "penyertaan setiap murid dalam sekurang-kurangnya satu sukan"),
    "Data PAJSK": (147, "Data PAJSK", "rekod penyertaan dan pencapaian kokurikulum murid"),
    "Kelab & Persatuan": (85, "Kelab & Persatuan", "jadual aktiviti, keahlian dan laporan kelab serta persatuan"),
    "Kelab Doktor Muda": (143, "Kelab Doktor Muda", "aktiviti penjagaan kesihatan dan amalan kebersihan murid"),
    "Kelab Kitar Semula": (144, "Kelab Kitar Semula", "kempen kutipan dan projek guna semula bahan"),
    "Kelab Muzik": (145, "Kelab Muzik", "latihan muzik dan persediaan persembahan murid"),
    "Kelab TVPSS/Buku": (146, "Kelab TVPSS/Buku", "rakaman rancangan sekolah dan ulasan buku murid"),
    "Kokurikulum 1": (106, "Kokurikulum 1", "pendaftaran dan rekod penyertaan kokurikulum"),
    "Kokurikulum 2": (232, "Kokurikulum 2", "laporan perjumpaan dan aktiviti kokurikulum"),
    "Pandu Puteri Tunas": (137, "Pandu Puteri Tunas", "aktiviti berpasukan dan latihan kemahiran ahli pandu puteri"),
    "Pasukan Sekolah": (120, "Pasukan Sekolah", "persediaan pakaian dan kelengkapan pasukan sekolah"),
    "Pengakap": (136, "Pengakap", "latihan simpulan, perkhemahan dan khidmat masyarakat"),
    "Persatuan Agama Islam": (142, "Persatuan Agama Islam", "aktiviti kerohanian dan penghayatan nilai murni"),
    "Persatuan Bahasa": (141, "Persatuan Bahasa", "aktiviti bercerita, bacaan dan pertuturan murid"),
    "Puteri Islam": (138, "Puteri Islam", "perjumpaan, latihan kemahiran dan aktiviti khidmat ahli"),
    "Rumah Biru": (132, "Rumah Biru", "latihan dan penyertaan atlet Rumah Biru"),
    "Rumah Hijau": (134, "Rumah Hijau", "latihan dan penyertaan atlet Rumah Hijau"),
    "Rumah Kuning": (133, "Rumah Kuning", "latihan dan penyertaan atlet Rumah Kuning"),
    "Rumah Merah": (131, "Rumah Merah", "latihan dan penyertaan atlet Rumah Merah"),
    "Rumah Sukan Prasekolah": (135, "Rumah Sukan Prasekolah", "latihan dan acara sukan murid prasekolah"),
    "STEM & Robotik": (140, "STEM & Robotik", "projek reka cipta, pengaturcaraan dan binaan robot"),
    "Sukan": (13, "Sukan", "penyertaan, jadual acara dan laporan kejohanan sukan"),
    "Tunas Kadet Remaja": (139, "Tunas Kadet Remaja", "latihan kawad kaki, kerja berpasukan dan khidmat masyarakat"),
    "Unit Beruniform": (82, "Unit Beruniform", "perjumpaan dan pelaporan aktiviti semua unit beruniform"),
    # Koko 2027 (fail Sir Sanggara)
    "Pembangunan Sukan": (120, "Pembangunan Sukan", "pasukan sekolah, latihan dan penyertaan pertandingan"),
    "Sukan Tahunan": (13, "Sukan Tahunan", "persediaan rumah sukan dan kejohanan sukan tahunan"),
    "PAJSK, Pengiktirafan, Penyertaan & Penganjuran": (147, "PAJSK", "rekod PAJSK, pengiktirafan dan penyertaan pertandingan"),
    "RIMUP": (258, "RIMUP", "program perpaduan murid pelbagai kaum dan sekolah"),
    "Cyber Kids": (80, "Cyber Kids", "aktiviti komputer, pengekodan dan keselamatan siber murid"),
    "Kelab Kesenian": (145, "Kelab Kesenian", "latihan muzik, tarian dan persembahan murid"),
    "Kelab TVPSS": (146, "Kelab TVPSS", "rakaman dan siaran rancangan TV sekolah"),
    "Karnival Koakademik Bahasa Melayu": (40, "Karnival Koakademik BM", "pertandingan dan aktiviti karnival Bahasa Melayu"),
    "Karnival Koakademik Bahasa Inggeris": (40, "Karnival Koakademik BI", "pertandingan dan aktiviti karnival Bahasa Inggeris"),
    "Majlis Tilawah Al-Quran (MTQ)": (142, "MTQ", "latihan dan penyertaan Majlis Tilawah Al-Quran"),
    "STEM": (140, "STEM", "projek reka cipta, sains dan pertandingan STEM"),
    "Kebudayaan / Senam": (259, "Kebudayaan / Senam", "latihan senam sihat dan persembahan kebudayaan"),
}

# Jangan samakan jurulatih dengan pengurus, penyelaras atau ahli sukan.
# Babak untuk jurulatih, pengurus, ahli dan penyelaras mengikut pasukan.
PASUKAN = {
    "Bola Baling (L)": (107, 121, 114, 233, "Bimbing pasukan lelaki berlatih hantaran, jaringan dan pertahanan."),
    "Bola Baling (P)": (103, 122, 114, 233, "Latih pasukan perempuan menguasai hantaran, pergerakan dan jaringan."),
    "Bola Jaring": (19, 123, 112, 243, "Latih pemain menguasai gerak kaki, hantaran dan jaringan di gelanggang."),
    "Bola Keranjang": (252, 124, 112, 252, "Bimbing pemain berlatih menggelecek, menghantar dan menjaringkan bola."),
    "JK Badminton": (108, 125, 113, 250, "Latih pemain menguasai servis, pukulan dan gerak kaki di gelanggang."),
    "JK Bola Baling": (104, 121, 114, 233, "Rancang latihan teknik, strategi dan permainan berpasukan bola baling."),
    "JK Bola Sepak": (241, 126, 115, 241, "Latih kawalan bola, hantaran dan strategi pasukan menjelang perlawanan."),
    "JK Catur": (105, 127, 116, 234, "Bimbing pemain membaca kedudukan buah, merancang langkah dan berlatih untuk kejohanan."),
    "Merentas Desa": (109, 128, 118, 109, "Bimbing pelari membina daya tahan dan mengatur rentak larian merentas desa."),
    "Olahraga": (21, 128, 117, 249, "Rancang latihan acara balapan dan padang serta pantau kemajuan atlet."),
    "Ragbi": (110, 129, 120, 110, "Bimbing pemain menguasai hantaran, pergerakan dan kerjasama pasukan ragbi."),
    "Sepak Takraw": (111, 130, 120, 111, "Bimbing regu menguasai servis, kawalan bola dan strategi permainan."),
    "Raket": (108, 125, 113, 250, "Latih pemain menguasai servis, pukulan dan gerak kaki di gelanggang."),
    "Tunas Ragbi": (110, 129, 120, 110, "Bimbing pemain menguasai hantaran, pergerakan dan kerjasama pasukan ragbi."),
    "Pickleball": (256, 256, 113, 256, "Latih pemain menguasai servis, pukulan dink dan permainan di gelanggang pickleball."),
    "E-Sport": (257, 257, 120, 257, "Bimbing pemain berlatih strategi, kerja berpasukan dan etika permainan e-sukan."),
}

TAHAP = {
    "Ahli": 1, "Penolong Setiausaha": 2, "Penolong Penyelaras": 2, "Naib Setiausaha": 2,
    "Penolong Bendahari": 2, "Pelupusan": 2,
    "Pemeriksa": 2, "Pegawai Stor": 2, "Pegawai": 3, "Pengurus": 3, "Ketua": 3,
    "Penyelaras": 3, "Setiausaha": 3, "Bendahari": 3, "Naib Pengerusi": 3,
    "Timbalan Pengerusi": 4, "Penolong Kanan": 4, "Pengerusi": 4, "Jurulatih": 4,
}

# Beberapa jawatan menggunakan babak khusus yang berbeza daripada ahli biasa.
KHUSUS = {
    ("Aset JKPAK", "Pegawai"): 245,
    ("JK JKPAK/Aset", "Penyelaras"): 246,
    ("JK Bimbingan & Kaunseling", "Penyelaras"): 244,
    ("Aset JKPAK", "Pegawai Stor"): 167,
    ("Pentadbiran", "Penolong Kanan"): 180,
    ("BKGS", "Pengerusi"): 47, ("BKGS", "Naib Pengerusi"): 48,
    ("BKGS", "Setiausaha"): 49, ("BKGS", "Bendahari"): 50,
    ("JK ICT", "Ahli"): 163, ("JK ICT Sekolah", "Ahli"): 253,
    ("JK SKPMg2", "Ahli"): 174,
    ("JK Tatatertib", "Setiausaha"): 181, ("JK PBPPP/Prestasi", "Setiausaha"): 92,
    ("TS25", "Setiausaha"): 181, ("TS25", "Penyelaras"): 254,
    ("TS25", "Penolong Penyelaras"): 60,
    ("JK Kurikulum", "Setiausaha"): 10, ("JK HEM", "Setiausaha"): 11,
    ("JK Kokurikulum", "Setiausaha"): 12, ("JK Intervensi Tahun 1", "Setiausaha"): 247,
    ("JK PSS", "Setiausaha"): 255, ("JK PSS", "Penyelaras"): 248,
    ("JK MBMMBI", "Setiausaha"): 181, ("JK MBMMBI", "Penyelaras"): 190,
    ("JK PBS/PBD", "Setiausaha"): 181, ("JK PBS/PBD", "Naib Setiausaha"): 57,
    ("JK Peperiksaan", "Naib Setiausaha"): 240, ("Jadual Waktu", "Setiausaha"): 238,
    ("Penilaian & Peperiksaan", "Setiausaha"): 239,
    ("Sukan", "Penolong Setiausaha"): 14,
    ("JK HEM", "Penolong Kanan"): 72, ("JK Kokurikulum", "Penolong Kanan"): 15,
    ("Kelab Muzik", "Penyelaras"): 235, ("Persatuan Bahasa", "Penyelaras"): 237,
    ("STEM & Robotik", "Penyelaras"): 236,
    ("JK Induk HEM", "Setiausaha"): 11, ("Sukan Tahunan", "Penyelaras"): 14, ("STEM", "Ketua"): 236,
    ("Kelab Kesenian", "Ketua"): 235, ("Persatuan Bahasa", "Ketua"): 237,
}

# JK payung: jawatan unit di bawahnya sudah ada kad dalam JK unit itu sendiri, jadi langkau.
PAYUNG = {"JK Induk HEM", "1M1S", "Unit Beruniform", "Kelab & Persatuan", "Pembangunan Sukan", "Sukan Tahunan"}
# Kecuali jawatan payung yang tiada JK unit sendiri: tetap dapat kad.
PAYUNG_KAD = {("JK Induk HEM", "Pengurusan Kelas"), ("Pembangunan Sukan", "Pasukan Sekolah Raket")}
# Jawatan 2027 -> jawatan asas yang sudah ada babak dan tahap.
SETARA = {"Pemimpin": "Ketua", "Penolong Pemimpin": "Penolong Penyelaras", "Penolong": "Penolong Penyelaras",
          "Naib Ketua": "Penolong Penyelaras", "Guru Pembimbing": "Ahli", "Ahli (bersama semua guru kelas)": "Ahli",
          "Ketua (Disiplin & Pengawas)": "Ketua", "Penyelaras (Kebersihan & Keceriaan)": "Penyelaras"}
# Unit kecil HEM yang dipegang seorang guru: babak sendiri, tahap penyelaras.
UNIT_HEM = {"Murid Cicir": 227, "PPDa": 229, "Amalan Guru Penyayang": 69, "Mentor Mentee": 69,
            "Laman Minda Sihat / Duta Sahsiah": 244, "RMT / PS1M": 67, "EMK": 222, "BUDIMAS": 223, "PIBKS": 228,
            "Keselamatan": 221, "Kesihatan": 221, "Skuad Denggi": 221, "Ketua KPJ": 225, "Guru Penyiasat": 224}

DATA_JK = {
    "pentadbiran": {**URUS, **BILIK}, "kurikulum": AKADEMIK,
    "hem": MURID, "kokurikulum": KOKU,
}
INDUK = {"JK Kurikulum", "JK HEM", "JK Induk HEM", "JK Kokurikulum"}
# Setiausaha yang ditetapkan sekolah sebagai Legendary selain JK induk.
SU_LEGENDA = INDUK | {"JK PBS/PBD", "JK Peperiksaan", "Penilaian & Peperiksaan", "JK Pentaksiran", "JK PIBG"}
PERANAN = {"Ahli": "AJK", "Pen. Setiausaha": "Penolong Setiausaha",
           "Pen. Setiausaha (BI)": "Penolong Setiausaha",
           "Pen. Setiausaha (MT)": "Penolong Setiausaha"}
AYAT = {
    "Ahli": "Bantu urus {}.",
    "Penyelaras": "Selaraskan {}.",
    "Setiausaha": "Sediakan minit dan laporan berkaitan {}.",
    "Penolong Setiausaha": "Bantu setiausaha menyediakan rekod untuk {}.",
    "Naib Setiausaha": "Bantu setiausaha menyelaras {}.",
    "Penolong Penyelaras": "Bantu penyelaras mengurus {}.",
    "Penolong Bendahari": "Bantu bendahari menyemak rekod kewangan bagi {}.",
    "Pelupusan": "Semak dan sediakan rekod pelupusan bagi {}.",
    "Ketua": "Pimpin {} bersama ahli jawatankuasa.",
    "Pengerusi": "Pimpin mesyuarat dan pantau {}.",
    "Timbalan Pengerusi": "Bantu pengerusi merancang dan memantau {}.",
    "Naib Pengerusi": "Bantu pengerusi menyelaras {}.",
    "Penolong Kanan": "Pantau pelaksanaan dan tindakan susulan bagi {}.",
    "Bendahari": "Urus kutipan, perbelanjaan dan penyata kewangan bagi {}.",
    "Pegawai": "Selenggara rekod dan pantau {}.",
    "Pegawai Stor": "Urus stok, penerimaan dan pengeluaran bekalan sekolah.",
    "Pemeriksa": "Periksa lokasi, keadaan dan rekod aset serta laporkan perbezaan.",
}


def sukan(jk, per):
    latih, urus, ahli, selaras, panduan = PASUKAN[jk]
    jenis, asal = jk.removeprefix("JK "), per
    per = {"Ketua 1M1S": "Penyelaras", "AJK 1M1S": "Ahli"}.get(per, per.split(" Pasukan")[0])
    if per == "Jurulatih":
        return 4, latih, f"Jurulatih {jenis}", panduan
    if per == "Pengurus":
        return 3, urus, f"Pengurus {jenis}", f"Urus pendaftaran, kelengkapan dan perjalanan pasukan {jenis} ke pertandingan."
    if per == "Ahli":
        return 1, ahli, f"AJK {jenis}", f"Bantu sediakan peralatan, catat kehadiran dan kendalikan aktiviti {jenis}."
    if asal == "Ketua 1M1S":
        return 3, selaras, f"Ketua {jenis}", f"Selaraskan aktiviti 1M1S {jenis} untuk semua murid."
    if per == "Penyelaras":
        return 3, selaras, f"Penyelaras {jenis}", f"Selaraskan jadual latihan, penggunaan peralatan dan penyertaan {jenis}."
    raise ValueError(f"Semak peranan sukan bagi {jk}.")


def panitia(jk, per):
    subjek, kp, su, ahli = PANITIA_JK[jk]
    if per == "Ketua":
        return 4, kp, f"Ketua Panitia {subjek}", f"Pimpin perancangan pengajaran dan semak kemajuan murid dalam {subjek}."
    if per == "Setiausaha":
        return 3, su, f"Setiausaha Panitia {subjek}", f"Sediakan minit, urus fail dan rekod tindakan Panitia {subjek}."
    if per == "Ahli":
        return 1, ahli, f"AJK Panitia {subjek}", f"Kongsi bahan pengajaran dan bantu jalankan program Panitia {subjek}."
    raise ValueError(f"Semak peranan panitia bagi {jk}.")


def peranan_jk(bidang, jk, per):
    if jk in PASUKAN:
        return sukan(jk, per)
    if jk in PANITIA_JK:
        return panitia(jk, per)
    asal = per
    if (jk, per) == ("Pembangunan Sukan", "Pasukan Sekolah Raket"):
        return sukan("Raket", "Jurulatih")
    if (jk, per) == ("JK Induk HEM", "Pengurusan Kelas"):
        return 3, 260, "Penyelaras Pengurusan Kelas", "Selaraskan pengurusan kelas, rekod kehadiran dan tugas guru kelas."
    if jk == "JK Kokurikulum" and per == "Setiausaha Sukan":
        return 4, 13, "Setiausaha Sukan", AYAT["Setiausaha"].format("kejohanan dan penyertaan sukan")
    if per in UNIT_HEM:
        nama = per if per.startswith(("Ketua", "Guru")) else f"Penyelaras {per}"
        return TAHAP["Penyelaras"], UNIT_HEM[per], nama, f"Selaraskan {per} bersama {DATA_JK[bidang][jk][1]}."
    per = SETARA.get(per, per)
    if per.startswith("Pen. Setiausaha"):
        per = "Penolong Setiausaha"
    if jk not in DATA_JK[bidang] or per not in TAHAP:
        raise ValueError(f"Lengkapkan babak bagi {per} dalam {jk}.")
    seni, nama, skop = DATA_JK[bidang][jk]
    seni = KHUSUS.get((jk, per), seni)
    peranan = PERANAN.get(asal, asal).split(" (")[0]
    tajuk = f"{peranan} {nama}"
    tahap = TAHAP[per]
    if per == "Setiausaha" and jk in SU_LEGENDA:
        tahap = 5
    elif per == "Setiausaha" and jk == "Sukan":
        tahap = 4
    if jk in BILIK and per == "Penyelaras":
        huraian = f"Urus {skop} dan pastikan ruang sentiasa sedia digunakan."
    else:
        huraian = AYAT[per].format(skop)
    return tahap, seni, tajuk, huraian


# Padanan gelaran setara antara Carta & AJK dan Bidang Tugas 2027.
# Ketua, pengurus, penyelaras, ahli dan jurulatih kekal berasingan.
SEPADAN = {
    "Ketua Panitia PJK": "Ketua Panitia PJPK",
    "Pengerusi BKGS": "Pengerusi Kelab", "Naib Pengerusi BKGS": "Naib Pengerusi Kelab",
    "Setiausaha BKGS": "Setiausaha Kelab", "Bendahari BKGS": "Bendahari Kelab",
    "AJK BKGS": "Ahli Jawatankuasa", "Penolong Setiausaha Sukan": "Penolong SU Sukan",
    "Penyelaras Bantuan & Kebajikan": "Penyelaras Bantuan",
    "Penyelaras 3K & Bencana": "Penyelaras 3K",
    "Penyelaras RMT / PS1M": "Bantuan RMT", "Penyelaras BUDIMAS": "Bantuan Budimas",
    "Penyelaras Murid Cicir": "Penyelaras Cicir",
    "Penyelaras Unit Beruniform": "Penyelaras Badan Beruniform",
    "Penyelaras Pengawas & Disiplin": "Penyelaras Disiplin & Pengawas",
    "AJK Bantuan RMT": "Bantuan RMT", "AJK Bantuan Budimas": "Bantuan Budimas",
}


def baca_carta(teks):
    carta, _ = json.JSONDecoder().raw_decode(teks.split("window.AJK=", 1)[1].lstrip())
    staf = teks.partition("window.AJK.staf =")[2]
    if staf:
        baris = re.sub(r"(?m)^\s*//[^\n]*", "", staf).strip()
        carta["staf"], _ = json.JSONDecoder().raw_decode(baris)
    return carta


def lantikan(carta):
    for bidang, kumpulan in carta["jk"].items():
        for jk in kumpulan:
            for per, orang in jk["ahli"]:
                if jk["nama"] in PAYUNG and per not in TAHAP and (jk["nama"], per) not in PAYUNG_KAD:
                    continue
                for nama in orang:
                    yield bidang, jk["nama"], per, nama


# Kata jawatan dibuang untuk mengenal pasti unit yang sama, cth "Ketua Kelab Doktor Muda"
# dan "Penyelaras Kelab Doktor Muda", atau "PK Pentadbiran" dan "Penolong Kanan Pentadbiran".
# "Kelab" dan "Panitia" dikekalkan: Panitia Muzik dan Kelab Muzik ialah unit berbeza.
KATA_JAWATAN = {"pemimpin", "setiausaha", "naib", "penolong", "pen", "pengerusi", "timbalan", "ahli", "ajk",
                "penyelaras", "ketua", "pengurus", "pegawai", "jk", "su", "kanan", "pk",
                "persatuan", "sekolah", "jawatankuasa", "guru", "program", "dan"}
# Nama berbeza bagi unit yang sama antara Bidang Tugas dan carta AJK.
UNIT_SAMA = {
    frozenset({"hal", "ehwal", "murid"}): frozenset({"hem"}),
    frozenset({"jpms"}): frozenset({"jpms", "data"}),
    frozenset({"data"}): frozenset({"jpms", "data"}),
    frozenset({"aset", "jkpak"}): frozenset({"pengurusan", "aset"}),
    frozenset({"aset"}): frozenset({"aset", "pelupusan"}),
    frozenset({"tunas", "puteri"}): frozenset({"pandu", "puteri", "tunas"}),
    frozenset({"kelab", "tvpss", "buku"}): frozenset({"kelab", "tvpss"}),
    frozenset({"kelab", "bahasa"}): frozenset({"bahasa"}),
    frozenset({"bahasa", "arab"}): frozenset({"panitia", "bahasa", "arab"}),
    frozenset({"hip"}): frozenset({"hip", "ri"}),
    frozenset({"pss"}): frozenset({"pusat", "sumber"}),
    frozenset({"penilaian", "peperiksaan"}): frozenset({"pentaksiran"}),
    frozenset({"pentaksiran", "berasaskan"}): frozenset({"pbs", "pbd"}),
    frozenset({"e", "prema"}): frozenset({"e", "rph"}),
    frozenset({"minggu", "transisi"}): frozenset({"transisi", "tahun", "1"}),
    frozenset({"ict", "sekolah"}): frozenset({"ict"}),
    frozenset({"jpks"}): frozenset({"jpkas"}),
}


def unit(tajuk):
    kata = frozenset(w for w in re.findall(r"[a-z0-9@]+", tajuk.lower()) if w not in KATA_JAWATAN)
    return UNIT_SAMA.get(kata, kata) or tajuk


def buang_tindih(pek):
    """Buang kad AJK yang bertindih dengan kad lain bagi unit yang sama (tahap tertinggi kekal).
    Dua kad Bidang Tugas tidak digabungkan kerana sekolah menyenaraikannya sebagai tugas berasingan."""
    bt = lambda k: "ajk" not in k or k.get("utama", False)
    for nama, kad in pek.items():
        simpan = []
        for i, k in enumerate(kad):
            nilai = (k["tahap"], bt(k), -i)
            kalah = any(m["tajuk"] == k["tajuk"] and j < i or
                        unit(m["tajuk"]) == unit(k["tajuk"]) and not (bt(k) and bt(m))
                        and (m["tahap"], bt(m), -j) > nilai
                        for j, m in enumerate(kad) if j != i)
            if not kalah:
                simpan.append(k)
        kad[:] = sorted(simpan, key=lambda x: x["tahap"])
    return pek


def gabung_ajk(pek, carta):
    guru = {kunci(n): n for n in pek}
    staf = {kunci(n) for n, _ in carta.get("staf", [])}
    # Cari padanan pada jadual asal sahaja. Dua JK yang berlainan tidak
    # digabungkan walaupun namanya hampir sama atau dipegang guru yang sama.
    asal = {n: {k["tajuk"]: k for k in kad} for n, kad in pek.items()}
    diproses = set()
    for bidang, jk, per, nama in lantikan(carta):
        k = kunci(nama)
        if k in staf and k not in guru:
            continue
        if k not in guru:
            raise ValueError(f"Nama dalam {jk} belum dipadankan dengan senarai guru atau staf.")
        id_lantikan = (bidang, jk, per, k)
        if id_lantikan in diproses:
            continue
        diproses.add(id_lantikan)
        n = guru[k]
        tahap, seni, tajuk, huraian = peranan_jk(bidang, jk, per)
        padan = asal[n].get(SEPADAN.get(tajuk, tajuk))
        if padan is not None and "ajk" not in padan:
            rekod = padan
            rekod["utama"] = True
            if jk == "BKGS":
                rekod["tajuk"] = tajuk
        else:
            rekod = dict(bidang=BIDANG_JK[bidang], tajuk=tajuk, seni=seni,
                         tahap=tahap, ringkasan=huraian)
            pek[n].append(rekod)
        rekod["ajk"] = {"jk": jk, "jawatan": per, "bidang": bidang}
    return laras_tahap(buang_tindih(pek))


PEMBANTU_SU = re.compile(r"^(?:Naib Setiausaha|Penolong Setiausaha|Penolong SU) ")
KETUA_SU = re.compile(r"^(?:Setiausaha|SU) ")
SAMA_SU = {"peperiksaan": "pentaksiran"}


def kunci_su(tajuk):
    # Nombor siri (Penolong Setiausaha Kokurikulum 1) bukan sebahagian unit.
    return frozenset(SAMA_SU.get(w, w) for w in unit(tajuk) if not w.isdigit())


def laras_tahap(pek):
    """KP Legendary, SU panitia Rare; Naib/Penolong SU satu tahap di bawah SU; ketua unit koko Epic."""
    # Ketua Panitia memikul banyak kerja: Legendary. SU panitia kekal Rare.
    for kad in pek.values():
        for k in kad:
            if k["tajuk"].startswith("Ketua Panitia "):
                k["tahap"] = 5
            elif k["tajuk"].startswith("Setiausaha Panitia "):
                k["tahap"] = 3
    su = {}
    for kad in pek.values():
        for k in kad:
            if KETUA_SU.match(k["tajuk"]):
                su[kunci_su(k["tajuk"])] = max(su.get(kunci_su(k["tajuk"]), 0), k["tahap"])
    for kad in pek.values():
        for k in kad:
            if PEMBANTU_SU.match(k["tajuk"]) and kunci_su(k["tajuk"]) in su:
                k["tahap"] = max(1, su[kunci_su(k["tajuk"])] - 1)
            elif k["bidang"] == "Kokurikulum" and re.match(r"^(?:Ketua |Penyelaras Unit )", k["tajuk"]):
                k["tahap"] = 4
    return pek
