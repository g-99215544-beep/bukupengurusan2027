"""Padanan ejaan nama antara jadual, carta dan rekod guru."""
import re

# Padanan penuh yang telah disemak secara individu antara PDF dan jadual tugas.
# Tiada padanan anggaran atau padanan berdasarkan kedudukan baris.
ALIAS_NAMA = {
    "FATIN NUR SYASYA": "FATIN NUR SYASYA ABDUL KARIM",
    "MOHD SOLEHULHAFIZ MOHD SUHAIMI": "MOHAMAD SOLEHULHAFIZ MOHD SUHAIMI",
    "MAGALETCHUMI VEERAPEN": "MAGALETCHUMI VEERAPPEN",
    "AFFIQ NAQUIDDIN ALIAS": "AFFIQ NAQIUDDIN ALIAS",
}


def kunci(nama):
    bersih = " ".join(s for s in re.findall(r"[A-Z]+", nama.upper())
                      if s not in {"BIN", "BINTI", "BT", "B", "A", "L", "P", "AL", "AP"})
    return ALIAS_NAMA.get(bersih, bersih)
