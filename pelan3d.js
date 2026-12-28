// Pelan Sekolah 3D SK Sri Aman: model boleh pusing, zum dan tekan bilik.
// Kedudukan diambil dari Pelan Kecemasan 2026 (piksel pelan -> unit 3D). EDIT data BLOK/LAIN di bawah untuk ubah bilik.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const S = 0.1, CX = 460, CY = 350;            // skala & pusat pelan (piksel)
const X = px => (px - CX) * S, Z = py => (py - CY) * S;
const H = 3.3, DALAM = 7, KORIDOR = 2.4;       // tinggi aras, dalam bilik, lebar koridor (unit ~ meter)
// Warna sebenar bangunan (foto sekolah): dinding & tembok koridor krim, garis kuning, rangka kelabu gelap, jalur & tiang biru langit, bumbung biru kelabu
const KRIM = "#f5ecc9", BIRU = "#3a9ad9", GELAP = "#3d4856", KUNING = "#f0c33c", ATAP = "#56769e", MARUN = "#a3433a";

// koridor: 1 = koridor di sebelah selatan (+z), -1 = utara; Blok A & B menghadap menara tangga.
// Setiap blok: aras dari bawah (Aras 1) ke atas. Bilik: [nama, x0, x1] dalam piksel pelan.
const BLOK = [
  { nama: "Blok A", y: 174, koridor: 1, tanda: BIRU, aras: [
    [["Bilik Muzik",35,105],["Tangga",105,140],["Studio",140,190],["Stor Sukan",190,228],["Bilik Guru",228,396],["Tangga",396,440],["TL",440,480],["TP",480,510],["Stor Sukan",510,560]],
    [["Bilik j-QAF",35,105],["Tangga",105,140],["1 Bestari",140,228],["1 Cemerlang",228,313],["1 Gemilang",313,396],["Tangga",396,440],["Stor",440,480],["Tandas",480,560]],
    [["Kelas Pemulihan",35,105],["Tangga",105,140],["2 Bestari",140,228],["2 Cemerlang",228,313],["2 Gemilang",313,396],["Tangga",396,440],["Bilik Bahasa Cina",440,560]],
  ]},
  { nama: "Blok B", y: 365, koridor: -1, tanda: "#e07b39", aras: [
    [["TL",35,65],["Tangga",65,80],["Stor",80,105],["Ruang Persediaan",105,180],["Kantin Sekolah",180,440]],
    [["TP",35,65],["Tangga",65,80],["3 Bestari",80,180],["Bilik Mesyuarat",180,268],["Pejabat Sekolah & Bilik GB",268,368],["Bilik PK",368,440]],
    [["TL",35,65],["Tangga",65,80],["3 Cemerlang",80,180],["3 Gemilang",180,268],["6 Cemerlang",268,368],["6 Bestari",368,440]],
    [["TP",35,65],["Tangga",65,80],["War Room",80,212],["Maker Lab",212,316],["Bilik Aktiviti PAK21",316,440]],
  ]},
  { nama: "Blok C", y: 525, koridor: -1, tanda: "#2e9e6a", aras: [
    [["Tangga",15,35],["Prasekolah Nur Iman",35,200],["Bilik Kesihatan & Kedai Buku",262,378],["Bilik SPBT",378,438],["Tangga",493,513]],
    [["Tangga",15,35],["Tandas Guru (P)",35,80],["Tandas Guru (L)",80,125],["Pusat Sumber Sekolah",125,262],["Bilik Gerakan",262,312],["Bimbingan & Kaunseling",312,378],["Bengkel Reka Bentuk & Teknologi (RBT)",378,493],["Tangga",493,513]],
    [["Tangga",15,35],["Tandas Murid (P)",35,80],["Tandas Murid (L)",80,125],["4 Cemerlang",125,200],["4 Gemilang",200,262],["Makmal Sains 2",262,378],["Makmal Sains 1",378,493],["Tangga",493,513]],
    [["Tangga",15,35],["Tandas Murid (P)",35,125],["4 Bestari",125,200],["5 Gemilang",200,262],["5 Cemerlang",262,378],["5 Bestari",378,438],["Bilik Seni",438,493],["Tangga",493,513]],
  ]},
];
// Bangunan lain (satu aras): [nama, x0, y0, x1, y1, tinggi, warna dinding, warna bumbung, jenis]
const LAIN = [
  ["Surau", 600, 180, 660, 230, 3.5, KRIM, "#2e8b57"],
  ["Makmal Komputer", 668, 180, 712, 230, 3.5, KRIM, ATAP],
  ["Pos Pengawal", 630, 356, 656, 382, 2.8, KRIM, "#c0392b"], // segi empat sama, sebelah pintu pagar utama
  ["Pentas Persembahan", 463, 320, 505, 410, 1.2, "#8d6e63", null], // pentas sahaja, tiada bumbung
  ["Prasekolah Az-Zahra", 537, 463, 652, 510, 3.2, "#fde2ec", "#e91e63"],
  ["Bangunan PPKI", 515, 556, 647, 612, 3.5, KRIM, ATAP],
  ["Anjung Santai", 160, 245, 345, 290, 3, null, MARUN, "terbuka"],
  ["Laluan Berbumbung (Blok A – Dewan)", 556, 231, 742, 255, 2.8, null, MARUN, "terbuka"],
  ["Laluan Berbumbung (ke Dewan)", 716, 196, 750, 231, 2.8, null, MARUN, "terbuka"], // lekuk di celah Makmal Komputer & Dewan // video korporat 4:13: bumbung marun, tiang besi kelabu
  ["Dewan Terbuka Sri Aman (Tempat Berkumpul)", 748, 95, 880, 380, 8, null, ATAP, "terbuka"],
];

const WARNA_TAHUN = { 1: "#f6c945", 2: "#f39c4a", 3: "#e86a5c", 4: "#a77bd8", 5: "#5aa9e6", 6: "#4cc38a" };
function jenis(n) {
  const t = n.match(/^(\d) /);
  if (t) return ["Kelas Tahun " + t[1], WARNA_TAHUN[t[1]]];
  if (/Tangga/.test(n)) return ["Tangga", "#78909c"];
  if (/^T[LP]$|Tandas/.test(n)) return ["Tandas", "#b0bec5"];
  if (/Stor/.test(n)) return ["Stor", "#c8b79a"];
  if (/Prasekolah/.test(n)) return ["Prasekolah", "#f48fb1"];
  if (/Pejabat|PK|Mesyuarat|Bilik Guru|Persediaan/.test(n)) return ["Pentadbiran", "#3aa6a0"];
  if (/Makmal|Maker|War Room|PAK21/.test(n)) return ["Makmal / STEM", "#26c6da"];
  if (/Kantin/.test(n)) return ["Kantin", "#ffb74d"];
  return ["Bilik Khas", "#90caf9"];
}
// Bilik -> nama JK dalam ajk.js (untuk papar penyelaras bila bilik ditekan)
const JK_BILIK = [[/^Bilik Muzik/, "JK Bilik Muzik"], [/^Studio/, "JK Bilik Digital Studio"], [/^Bilik Guru/, "JK Bilik Guru"],
  [/j-QAF/i, "JK Bilik j-QAF"], [/Pemulihan/, "JK Bilik Pemulihan"], [/Bahasa Cina/, "JK Bilik Bahasa Cina"], [/Mesyuarat/, "JK Bilik Mesyuarat"],
  [/Kantin/, "JK Kantin"], [/Pusat Sumber/, "JK PSS"], [/Maker Lab/i, "JK Dewan Maker Lab"], [/Dewan/, "JK Dewan Aman"],
  [/Kaunseling/, "JK Bilik Kaunseling"], [/Makmal Sains/, "JK Bilik Makmal Sains"], [/Bilik Seni/, "JK Bilik PSV"],
  [/Makmal Komputer/, "JK Bilik Makmal Komputer"], [/^Surau/, "JK Surau"], [/Reka Bentuk/, "JK Bilik RBT"], [/SPBT/, "JK SPBT"],
  [/^Prasekolah/, "Prasekolah"], [/PPKI/, "JK PPKI"]];
// Laluan kecemasan (Pelan Kecemasan 2026): titik [x, y, aras] dalam piksel pelan; tamat di Tempat Berkumpul (Dewan Terbuka).
// blok/aras/x = untuk tapis laluan ikut bilik dipilih. Koridor: Blok A y209, Blok B y330, Blok C y490; menara tangga (418,268).
const KE_DEWAN_A = [[560, 243, 1], [745, 243, 1], [800, 243, 1]];                    // ikut laluan berbumbung ke Dewan
const KE_DEWAN = [[590, 440, 1], [590, 300, 1], [745, 300, 1], [800, 300, 1]];      // ruang antara Blok B & C -> Dewan
const BARAT_C = [[25, 490, 1], [25, 440, 1], ...KE_DEWAN];
const LALUAN = [
  { blok: "Blok A", aras: [1], pts: [[40, 232, 1], ...KE_DEWAN_A] },
  { blok: "Blok A", aras: [2], pts: [[140, 209, 2], [418, 209, 2], [418, 209, 1], [418, 232, 1], [560, 232, 1], ...KE_DEWAN_A] },
  { blok: "Blok A", aras: [3], pts: [[395, 209, 3], [122, 209, 3], [122, 209, 1], [122, 232, 1], [560, 232, 1], ...KE_DEWAN_A] },
  { blok: "Blok B", aras: [4], pts: [[90, 330, 4], [418, 330, 4], [418, 268, 4], [418, 268, 1], [453, 268, 1], [453, 440, 1], ...KE_DEWAN] },
  { blok: "Blok B", aras: [2, 3], pts: n => [[440, 330, n], [72, 330, n], [72, 330, 1], [25, 330, 1], [25, 440, 1], ...KE_DEWAN] },
  { blok: "Blok B", aras: [1], pts: [[440, 305, 1], [453, 305, 1], [453, 440, 1], ...KE_DEWAN] },
  { blok: "Blok C", aras: [1, 2, 3, 4], x: [0, 262], pts: n => [[262, 490, n], [25, 490, n], ...BARAT_C] },
  { blok: "Blok C", aras: [1, 2, 3, 4], x: [262, 600], pts: n => [[270, 490, n], [503, 490, n], [503, 490, 1], [520, 490, 1], [520, 440, 1], ...KE_DEWAN] },
].flatMap(l => typeof l.pts === "function" ? l.aras.map(n => ({ ...l, aras: [n], pts: l.pts(n) })) : [l]);
const namaPenuh = n => ({ TL: "Tandas Lelaki", TP: "Tandas Perempuan" })[n] || n;

// Label teks pada dinding / papan tanda
function teksTekstur(teks, latar, lebar = 256, tinggi = 128, fon = 30, jalur) {
  const c = document.createElement("canvas"); c.width = lebar; c.height = tinggi;
  const g = c.getContext("2d");
  if (latar) { g.fillStyle = latar; g.fillRect(0, 0, lebar, tinggi); }
  if (jalur) { g.fillStyle = jalur; g.fillRect(0, 0, lebar, tinggi * 0.16); }
  if (teks === "Tangga") { g.strokeStyle = "#a9b6c4"; g.lineWidth = 6; for (let i = 0; i < 9; i++) { const y = tinggi - i * tinggi / 8; g.beginPath(); g.moveTo(0, y); g.lineTo(lebar, y); g.stroke(); } }
  g.fillStyle = latar ? "#1d2622" : "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `bold ${fon}px system-ui, sans-serif`;
  const baris = [], kata = teks.split(" ");
  let b = "";
  for (const k of kata) { const cuba = b ? b + " " + k : k; if (g.measureText(cuba).width > lebar - 12 && b) { baris.push(b); b = k; } else b = cuba; }
  baris.push(b);
  baris.forEach((s, i) => g.fillText(s, lebar / 2, tinggi / 2 + (i - (baris.length - 1) / 2) * fon * 1.1));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function papan(teks, warna = "#0f4c3a") {
  const c = document.createElement("canvas"), g = c.getContext("2d"), fon = 44;
  g.font = `bold ${fon}px system-ui, sans-serif`;
  c.width = Math.ceil(g.measureText(teks).width) + 40; c.height = 72;
  g.font = `bold ${fon}px system-ui, sans-serif`;
  g.fillStyle = warna; g.beginPath(); g.roundRect(0, 0, c.width, c.height, 18); g.fill();
  g.fillStyle = "#fff"; g.textBaseline = "middle"; g.fillText(teks, 20, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
  s.scale.set(c.width / c.height * 3.4, 3.4, 1); s.renderOrder = 10;
  return s;
}
const kotak = (w, h, d, warna, x, y, z) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: warna }));
  m.position.set(x, y, z); return m;
};
function bumbung(w, d, warna) { // bumbung pelana memanjang paksi x
  const bentuk = new THREE.Shape([new THREE.Vector2(-d / 2 - 0.6, 0), new THREE.Vector2(d / 2 + 0.6, 0), new THREE.Vector2(0, Math.min(2.2, d * 0.28))]);
  const g = new THREE.ExtrudeGeometry(bentuk, { depth: w + 1.2, bevelEnabled: false });
  g.rotateY(Math.PI / 2); g.translate(-(w + 1.2) / 2, 0, 0);
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: warna }));
}

export function mula(bekas, panel, cari, butangAras) {
  const pemapar = new THREE.WebGLRenderer({ antialias: true });
  pemapar.setPixelRatio(Math.min(devicePixelRatio, 2));
  bekas.appendChild(pemapar.domElement);
  const adegan = new THREE.Scene();
  adegan.background = new THREE.Color("#cfe8f5");
  const kamera = new THREE.PerspectiveCamera(45, 1, 0.5, 600);
  const kawal = new OrbitControls(kamera, pemapar.domElement);
  kawal.target.set(2, 0, 0); kawal.enableDamping = true; kawal.maxPolarAngle = Math.PI / 2.1;
  kawal.minDistance = 10; kawal.maxDistance = 220;
  adegan.add(new THREE.HemisphereLight("#ffffff", "#7a8f6a", 1.6));
  const mentari = new THREE.DirectionalLight("#ffffff", 1.4); mentari.position.set(40, 80, 30); adegan.add(mentari);

  // Tanah, kawasan sekolah, laluan
  const tanah = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: "#9ccc65" }));
  tanah.rotation.x = -Math.PI / 2; tanah.position.y = -0.05; adegan.add(tanah);
  const kawasan = kotak(X(885) - X(15), 0.1, Z(620) - Z(80), "#d7dcd3", (X(15) + X(885)) / 2, 0, (Z(80) + Z(620)) / 2); adegan.add(kawasan);
  for (const [x, z] of [[-48, -30], [-48, 30], [20, -30], [38, 32], [52, -25], [-30, 30], [10, 30], [55, 12]]) {
    adegan.add(kotak(0.5, 2, 0.5, "#6d4c41", x, 1, z));
    const daun = new THREE.Mesh(new THREE.SphereGeometry(1.8, 12, 10), new THREE.MeshLambertMaterial({ color: "#43a047" }));
    daun.position.set(x, 3.4, z); adegan.add(daun);
  }

  const bilik = [], arasObj = [], bumbungObj = [];
  const mx0 = X(396), mx1 = X(440), mz0 = Z(248), mz1 = Z(288), mx = (mx0 + mx1) / 2, mzc = (mz0 + mz1) / 2;
  // Aras (indeks dari 0) yang ada jejantas ke menara: pagar koridor dibuka di situ
  const JEJANTAS = { "Blok A": [1, 2], "Blok B": [1, 2, 3] }, LEBAR_J = 2.4;
  for (const blok of BLOK) {
    const k = blok.koridor || 1, z0 = Z(blok.y), zBilik = z0 - k * KORIDOR / 2, zKor = z0 + k * DALAM / 2;
    const xMin = Math.min(...blok.aras.flat().map(b => X(b[1]))), xMax = Math.max(...blok.aras.flat().map(b => X(b[2])));
    const lebar = xMax - xMin, xm = (xMin + xMax) / 2;
    blok.aras.forEach((senarai, i) => {
      const kump = new THREE.Group(); kump.userData.aras = i + 1; kump.position.y = i * H;
      { const tepi = new THREE.MeshLambertMaterial({ color: GELAP }), atas = new THREE.MeshLambertMaterial({ color: "#e6e2d6" });
        const l = new THREE.Mesh(new THREE.BoxGeometry(lebar + 0.4, 0.3, DALAM + KORIDOR + 0.4), [tepi, tepi, atas, tepi, tepi, tepi]); l.position.set(xm, 0.15, z0); kump.add(l); } // lantai
      // Tembok pengadang koridor (dibuka di sambungan jejantas) + tembok di kedua-dua hujung koridor
      const zPagar = zKor + k * (KORIDOR / 2 + 0.1);
      const buka = (JEJANTAS[blok.nama] || []).includes(i) ? [[xMin, mx - LEBAR_J / 2], [mx + LEBAR_J / 2, xMax]] : [[xMin, xMax]];
      for (const [a, b] of buka) kump.add(kotak(b - a, 1, 0.2, KRIM, (a + b) / 2, 0.8, zPagar), kotak(b - a, 0.12, 0.26, KUNING, (a + b) / 2, 1.34, zPagar));
      for (const x of [xMin - 0.1, xMax + 0.1]) kump.add(kotak(0.2, 1, KORIDOR + 0.2, KRIM, x, 0.8, zKor + k * 0.1));
      // dinding hujung blok: jalur biru langit + bucu kelabu gelap (seperti foto)
      for (const x of [xMin - 0.04, xMax + 0.04]) {
        kump.add(kotak(0.06, 0.35, DALAM, BIRU, x, H * 0.62, zBilik));
        for (const dz of [-DALAM / 2, DALAM / 2]) kump.add(kotak(0.4, H, 0.4, GELAP, x, H / 2, zBilik + dz));
      }
      for (const x of new Set(senarai.flatMap(([, a, b]) => [X(a), X(b)]))) kump.add(kotak(0.35, H - 0.3, 0.35, GELAP, x, 0.3 + (H - 0.3) / 2, zPagar)); // tiang koridor
      for (const [nama, a, b] of senarai) {
        const w = X(b) - X(a) - 0.15, [jn, warna] = jenis(nama), penuh = namaPenuh(nama);
        const lbl = new THREE.MeshLambertMaterial({ map: teksTekstur(penuh, KRIM, Math.max(128, Math.round(w * 40)), 120, 26, warna) }); // dinding krim + jalur warna kategori
        const dinding = new THREE.MeshLambertMaterial({ color: KRIM });
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, H - 0.4, DALAM), [dinding, dinding, new THREE.MeshLambertMaterial({ map: teksTekstur(penuh, warna, Math.max(128, Math.round(w * 40)), Math.round(DALAM * 40), 26) }), dinding, lbl, lbl.clone()]);
        m.position.set((X(a) + X(b)) / 2, 0.3 + (H - 0.4) / 2, zBilik);
        m.userData = { nama: penuh, blok: blok.nama, aras: i + 1, jenis: jn };
        kump.add(m); bilik.push(m);
      }
      adegan.add(kump); arasObj.push({ kump, blok: blok.nama });
    });
    const atap = bumbung(lebar, DALAM + KORIDOR, ATAP);
    atap.position.set(xm, blok.aras.length * H + 0.1, z0); atap.userData.lantai = blok.aras.length;
    const tanda = papan(blok.nama, blok.tanda); tanda.position.set(xm, blok.aras.length * H + 4.2, z0);
    adegan.add(atap, tanda); bumbungObj.push(atap, tanda); tanda.userData.lantai = blok.aras.length;
  }
  // Menara tangga di antara Blok A & B (Aras 1–4) + jejantas: Blok A <-> menara (Aras 2–3), menara <-> Blok B (Aras 2–4)
  const tepiA = Z(BLOK[0].y) + (DALAM + KORIDOR) / 2, tepiB = Z(BLOK[1].y) - (DALAM + KORIDOR) / 2;
  for (let i = 0; i < 4; i++) {
    const kump = new THREE.Group(); kump.userData.aras = i + 1; kump.position.y = i * H;
    const m = new THREE.Mesh(new THREE.BoxGeometry(mx1 - mx0, H, mz1 - mz0), new THREE.MeshLambertMaterial({ map: teksTekstur("Tangga", KRIM, 160, 160, 26) }));
    m.position.set(mx, H / 2, mzc);
    m.userData = { nama: "Menara Tangga", blok: "Antara Blok A & B", aras: i + 1, jenis: "Jejantas ke Blok A (Aras 2–3) & Blok B (Aras 2–4)", pandang: [26, 9, 3] };
    kump.add(m); bilik.push(m);
    for (const [cx, cz] of [[mx0, mz0], [mx1, mz0], [mx0, mz1], [mx1, mz1]]) kump.add(kotak(0.5, H, 0.5, BIRU, cx, H / 2, cz));
    const jejantas = (za, zb) => { const d = zb - za, zc = (za + zb) / 2, t = LEBAR_J / 2; // lantai + tembok di kedua-dua tepi
      kump.add(kotak(LEBAR_J, 0.25, d, "#cfd8dc", mx, 0.15, zc), kotak(0.2, 1.1, d, KRIM, mx - t, 0.8, zc), kotak(0.2, 1.1, d, KRIM, mx + t, 0.8, zc), kotak(0.26, 0.12, d, KUNING, mx - t, 1.4, zc), kotak(0.26, 0.12, d, KUNING, mx + t, 1.4, zc)); };
    const pintu = z => kump.add(kotak(1.8, 2.4, 0.1, "#1b2428", mx, 1.5, z));
    if (JEJANTAS["Blok A"].includes(i)) { jejantas(tepiA, mz0); pintu(mz0 - 0.05); }
    if (JEJANTAS["Blok B"].includes(i)) { jejantas(mz1, tepiB); pintu(mz1 + 0.05); }
    if (i === 1) { // tulisan sebenar pada tembok jejantas Aras 2, menghadap pintu pagar (foto sekolah)
      const c = document.createElement("canvas"); c.width = 1024; c.height = 128; const g = c.getContext("2d");
      g.fillStyle = KRIM; g.fillRect(0, 0, 1024, 128); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 78px system-ui, sans-serif";
      const kiri = "WE ", kanan = " SK SRI AMAN", jk = g.measureText(kiri).width, jh = g.measureText("♥").width, jn = g.measureText(kanan).width, x0 = 512 - (jk + jh + jn) / 2;
      g.textAlign = "left"; g.fillStyle = "#1d2228"; g.fillText(kiri, x0, 68); g.fillText(kanan, x0 + jk + jh, 68); g.fillStyle = "#e53935"; g.fillText("♥", x0 + jk, 68);
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
      const pj = tepiB - mz1, lbl = new THREE.Mesh(new THREE.PlaneGeometry(pj, 1.05), new THREE.MeshLambertMaterial({ map: tx }));
      lbl.rotation.y = Math.PI / 2; lbl.position.set(mx + LEBAR_J / 2 + 0.11, 0.8, (mz1 + tepiB) / 2); kump.add(lbl);
    }
    adegan.add(kump); arasObj.push({ kump });
  }
  { const atap = bumbung(mx1 - mx0, mz1 - mz0, ATAP); atap.position.set(mx, 4 * H + 0.1, mzc); adegan.add(atap); bumbungObj.push(atap); }

  // Dewan Sri Aman (video korporat 4:13): atas berdinding zink putih kelabu + banner, bumbung condong marun di tengah,
  // bawah terbuka bertiang besi kelabu gelap, lantai gelanggang biru, dinding kuning di belakang (pentas)
  function dewanSriAman(atap, w, d, x, z, h) {
    const zink = new THREE.MeshLambertMaterial({ color: "#e4e7ea" });
    atap.material = [zink, atap.material]; // muka pelana (hujung) zink, cerun bumbung biru kelabu
    const bawah = 4.2, t = h - bawah, yc = bawah + t / 2;
    adegan.add(kotak(w, t, 0.15, "#e4e7ea", x, yc, z - d / 2), kotak(w, t, 0.15, "#e4e7ea", x, yc, z + d / 2),
      kotak(0.15, t, d, "#e4e7ea", x - w / 2, yc, z), kotak(0.15, t, d, "#e4e7ea", x + w / 2, yc, z));
    for (const [sx, sz, pj, putar] of [[0, -1, w, false], [0, 1, w, false], [-1, 0, d, true], [1, 0, d, true]]) { // bumbung condong marun
      const c = kotak(putar ? 2.4 : pj + 4.8, 0.12, putar ? pj : 2.4, MARUN, x + sx * (w / 2 + 1.1), bawah - 0.45, z + sz * (d / 2 + 1.1));
      if (putar) c.rotation.z = -sx * 0.38; else c.rotation.x = sz * 0.38;
      adegan.add(c);
    }
    adegan.add(kotak(w - 0.8, bawah, 0.25, KUNING, x, bawah / 2, z - d / 2 + 0.3)); // dinding kuning belakang pentas
    const c = document.createElement("canvas"); c.width = 512; c.height = 128; const g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, 512, 128); g.fillStyle = "#c62828"; g.fillRect(0, 0, 70, 128); g.fillRect(442, 0, 70, 128);
    g.fillStyle = "#b71c1c"; g.textAlign = "center"; g.font = "bold 30px system-ui, sans-serif"; g.fillText("DEWAN", 256, 44);
    g.font = "bold 54px system-ui, sans-serif"; g.fillText("SRI AMAN", 256, 100);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const lb = Math.min(d * 0.45, 11), ban = new THREE.Mesh(new THREE.PlaneGeometry(lb, lb / 4), new THREE.MeshLambertMaterial({ map: tx }));
    ban.rotation.y = -Math.PI / 2; ban.position.set(x - w / 2 - 0.1, yc + 0.1, z); adegan.add(ban); // dinding tepi menghadap sekolah
  }

  for (const [nama, x0, y0, x1, y1, h, dinding, atap, jn] of LAIN) {
    const w = X(x1) - X(x0), d = Z(y1) - Z(y0), x = (X(x0) + X(x1)) / 2, z = (Z(y0) + Z(y1)) / 2;
    let m;
    if (jn === "terbuka") { // tiang + bumbung, lantai gelanggang
      m = kotak(w, 0.2, d, nama.startsWith("Dewan") ? "#3f7fbf" : "#bcaaa4", x, 0.1, z);
      const n = Math.max(2, Math.round(Math.max(w, d) / 4)); // tiang setiap ~4 unit
      for (let i = 0; i <= n; i++) for (const sz of [-1, 1]) {
        const f = i / n - 0.5, [px, pz] = w >= d ? [x + f * (w - 0.6), z + sz * (d / 2 - 0.3)] : [x + sz * (w / 2 - 0.3), z + f * (d - 0.6)];
        adegan.add(kotak(0.4, h, 0.4, nama.startsWith("Dewan") ? "#4a5560" : "#78909c", px, h / 2, pz));
      }
      const r = w > d ? bumbung(w, d, atap) : bumbung(d, w, atap);
      if (w <= d) r.rotation.y = Math.PI / 2;
      r.position.set(x, h, z); adegan.add(r);
      if (nama.startsWith("Dewan")) dewanSriAman(r, w, d, x, z, h);
    } else {
      m = kotak(w, h, d, dinding, x, h / 2, z);
      if (atap) { const r = w >= d ? bumbung(w, d, atap) : bumbung(d, w, atap);
      if (w < d) r.rotation.y = Math.PI / 2;
      r.position.set(x, h, z); adegan.add(r); }
    }
    m.userData = { nama, blok: "", aras: 1, ...(nama.startsWith("Dewan") && { pandang: [-22, 9, 4] }), jenis: jn === "terbuka" ? (nama.startsWith("Laluan") ? "Laluan pejalan kaki berbumbung" : "Kawasan terbuka") : atap ? "Bangunan" : "Pentas terbuka (tiada bumbung)" };
    adegan.add(m); bilik.push(m);
    { const p = papan(nama.replace(/ \(.*/, ""), "#37474f"); p.scale.multiplyScalar(0.6); p.position.set(x, h + 3, z); adegan.add(p); }
  }

  // Pagar sempadan timur: bucu Dewan Terbuka -> pintu pagar utama -> papan tanda -> bucu Bengkel RBT (ikut lakaran & foto)
  const PAGAR = [[[790, 384], [668, 384]], [[668, 480], [664, 556]]], PINTU = [[668, 384], [668, 448]], PAPAN = [[668, 450], [668, 480]];
  const tiangPagar = (px, py) => { adegan.add(kotak(0.7, 2.8, 0.7, KUNING, X(px), 1.4, Z(py)), kotak(0.85, 0.2, 0.85, BIRU, X(px), 2.9, Z(py))); }; // tiang kuning, penutup biru
  for (const [[ax, ay], [bx, by]] of PAGAR) {
    const dx = X(bx) - X(ax), dz = Z(by) - Z(ay), pj = Math.hypot(dx, dz);
    const p = kotak(pj, 1.8, 0.15, "#b0bec5", (X(ax) + X(bx)) / 2, 0.9, (Z(ay) + Z(by)) / 2);
    p.rotation.y = -Math.atan2(dz, dx);
    p.userData = { nama: "Pagar Sekolah", blok: "", aras: 1, jenis: "Pagar sempadan" };
    adegan.add(p); bilik.push(p); tiangPagar(ax, ay); tiangPagar(bx, by);
  }
  { // pintu gelangsar besi bergeriji (tekstur lutsinar)
    const [[ax, ay], [, by]] = PINTU, pj = Z(by) - Z(ay), c = document.createElement("canvas"); c.width = 512; c.height = 128;
    const g = c.getContext("2d"); g.fillStyle = "#c5ccd3";
    g.fillRect(0, 0, 512, 10); g.fillRect(0, 60, 512, 8); g.fillRect(0, 118, 512, 10);
    for (let x = 0; x < 512; x += 16) g.fillRect(x, 0, 5, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(pj, 2.4), new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
    m.rotation.y = Math.PI / 2; m.position.set(X(ax), 1.25, (Z(ay) + Z(by)) / 2);
    m.userData = { nama: "Pintu Pagar Utama", blok: "", aras: 1, jenis: "Pintu masuk utama sekolah", pandang: [16, 7, 6] }; // pandang dari luar pagar
    adegan.add(m); bilik.push(m); tiangPagar(ax, ay); tiangPagar(ax, by);
    const p = papan("Pintu Pagar Utama", "#37474f"); p.scale.multiplyScalar(0.6); p.position.set(X(ax), 4.6, (Z(ay) + Z(by)) / 2); adegan.add(p); }
  { // dinding papan tanda sekolah: biru + putih, bingkai kuning (menghadap jalan, sebelah timur)
    const [[ax, ay], [, by]] = PAPAN, pj = Z(by) - Z(ay), c = document.createElement("canvas"); c.width = 512; c.height = 200;
    const g = c.getContext("2d");
    g.fillStyle = KUNING; g.fillRect(0, 0, 512, 200); g.fillStyle = BIRU; g.fillRect(14, 14, 230, 186); g.fillStyle = "#fbfbf7"; g.fillRect(244, 14, 254, 186);
    g.fillStyle = "#111"; g.textAlign = "center"; g.font = "bold 34px system-ui, sans-serif"; g.fillText("SEKOLAH KEBANGSAAN", 256, 92);
    g.font = "bold 58px system-ui, sans-serif"; g.fillText("SRI AMAN", 256, 158);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const muka = new THREE.MeshLambertMaterial({ map: t }), lain = new THREE.MeshLambertMaterial({ color: KRIM });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.4, pj), [muka, lain, lain, lain, lain, lain]);
    m.position.set(X(ax), 1.2, (Z(ay) + Z(by)) / 2);
    m.userData = { nama: "Papan Tanda Sekolah", blok: "", aras: 1, jenis: "Dinding nama sekolah di pintu pagar utama", pandang: [14, 5, 3] };
    adegan.add(m); bilik.push(m); tiangPagar(ax, by); }

  // Aras: sorok aras di atas aras dipilih supaya bilik di dalam boleh dilihat
  let arasMaks = 9;
  function tetapAras(n) {
    arasMaks = n;
    arasObj.forEach(o => o.kump.visible = o.kump.userData.aras <= n);
    bumbungObj.forEach(o => o.visible = n === 9); // bumbung & papan blok hanya pada paparan Semua
    butangAras.querySelectorAll("button[data-aras]").forEach(b => b.toggleAttribute("aria-pressed", +b.dataset.aras === n));
  }
  butangAras.innerHTML = [["Semua", 9], ["Aras 1", 1], ["Aras 2", 2], ["Aras 3", 3], ["Aras 4", 4]]
    .map(([t, n]) => `<button type="button" data-aras="${n}">${t}</button>`).join("");
  butangAras.insertAdjacentHTML("beforeend", `<button type="button" class="kecemasan" data-kecemasan>🚨 Laluan Kecemasan</button>`);
  butangAras.onclick = e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.aras) tetapAras(+b.dataset.aras); else togolKecemasan(); };
  tetapAras(9);

  // Laluan kecemasan: anak panah merah bergerak (nampak tembus bangunan) ke Tempat Berkumpul
  const P3 = ([px, py, a]) => new THREE.Vector3(X(px), a === 1 ? 0.6 : (a - 1) * H + 0.9, Z(py));
  const panahMat = new THREE.MeshBasicMaterial({ color: "#ff1744", depthTest: false, transparent: true, opacity: 0.95 });
  const garisMatK = new THREE.MeshBasicMaterial({ color: "#ff5252", depthTest: false, transparent: true, opacity: 0.45 });
  const panahGeo = new THREE.ConeGeometry(0.55, 1.3, 12), atas = new THREE.Vector3(0, 1, 0);
  const kecemasan = new THREE.Group(); kecemasan.visible = false; adegan.add(kecemasan);
  const laluan = LALUAN.map(l => {
    const g = new THREE.Group(), titik = l.pts.map(P3), seg = [];
    let jum = 0;
    for (let i = 1; i < titik.length; i++) {
      const a = titik[i - 1], b = titik[i], pj = a.distanceTo(b); if (!pj) continue;
      seg.push({ a, b, mula: jum, pj, arah: b.clone().sub(a).normalize() }); jum += pj;
      const tiub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, pj, 6), garisMatK);
      tiub.position.copy(a).add(b).multiplyScalar(0.5); tiub.quaternion.setFromUnitVectors(atas, seg.at(-1).arah); tiub.renderOrder = 5; g.add(tiub);
    }
    const panah = Array.from({ length: Math.ceil(jum / 3) }, () => { const m = new THREE.Mesh(panahGeo, panahMat); m.renderOrder = 6; g.add(m); return m; });
    kecemasan.add(g);
    return { ...l, g, seg, jum, panah };
  });
  { // penanda Tempat Berkumpul (Dewan Terbuka)
    const cincin = new THREE.Mesh(new THREE.RingGeometry(5, 6.2, 40), new THREE.MeshBasicMaterial({ color: "#00c853", side: THREE.DoubleSide, depthTest: false, transparent: true, opacity: 0.8 }));
    cincin.rotation.x = -Math.PI / 2; cincin.position.set(X(814), 0.3, Z(240)); cincin.renderOrder = 6; kecemasan.add(cincin);
    const t = papan("TEMPAT BERKUMPUL", "#00a043"); t.position.set(X(814), 12, Z(240)); kecemasan.add(t);
  }
  function gerakPanah(t) {
    if (!kecemasan.visible) return;
    const anjak = (t / 1000 * 2.5) % 3; // 2.5 unit/saat
    for (const l of laluan) if (l.g.visible) l.panah.forEach((m, i) => {
      const d = i * 3 + anjak; if (d > l.jum) { m.visible = false; return; }
      const s = l.seg.find(s => d <= s.mula + s.pj) || l.seg.at(-1);
      m.visible = true; m.position.copy(s.a).addScaledVector(s.arah, d - s.mula); m.quaternion.setFromUnitVectors(atas, s.arah);
    });
  }
  function tapisLaluan(u) { // bilik dipilih -> tunjuk laluan dari bilik itu sahaja
    const x = u && dipilih ? dipilih.getWorldPosition(new THREE.Vector3()).x / S + CX : 0;
    const padan = l => u && u.blok === l.blok && l.aras.includes(u.aras) && (!l.x || (x >= l.x[0] && x < l.x[1]));
    const ada = laluan.some(padan);
    laluan.forEach(l => l.g.visible = !ada || padan(l));
    return ada;
  }
  function togolKecemasan(paksa) {
    kecemasan.visible = paksa ?? !kecemasan.visible;
    butangAras.querySelector("[data-kecemasan]").toggleAttribute("aria-pressed", kecemasan.visible);
    if (!kecemasan.visible) return;
    tetapAras(9);
    const ada = tapisLaluan(dipilih && dipilih.userData);
    if (!ada) { pilih(null); pandangAwal(); }
    panel.innerHTML = `<button type="button" class="tutup" aria-label="Tutup">✕</button><b>🚨 Laluan Kecemasan</b>
      <div>${ada ? `Dari <b>${dipilih.userData.nama}</b> (${dipilih.userData.blok}, Aras ${dipilih.userData.aras}): ` : ""}Ikut anak panah merah. Turun ikut tangga terdekat dan berkumpul di <b>Tempat Berkumpul (Dewan Terbuka)</b>.</div>
      <div class="muted">${ada ? "Tekan bilik lain untuk lihat laluannya." : "Tekan mana-mana bilik untuk lihat laluan dari bilik itu."} Jangan berlari, jangan berpatah balik.</div>`;
    panel.hidden = false; panel.querySelector(".tutup").onclick = () => togolKecemasan(false);
  }

  // Pilih bilik
  let dipilih = null;
  const kelip = new THREE.Color("#ffeb3b");
  function penyelaras(nama) { // guna SEMUA_JK & namaBtn dari index.html
    const k = JK_BILIK.find(([re]) => re.test(nama)), j = k && typeof SEMUA_JK !== "undefined" && SEMUA_JK.find(x => x.nama === k[1]);
    if (!j) return "";
    const ahli = j.ahli.slice(0, 2).map(([peranan, n]) => `<div>${peranan}: ${[].concat(n).map(x => namaBtn(x)).join(", ")}</div>`).join("");
    return ahli + `<div><button type="button" class="tugas" data-jk="${j.nama}">${j.nama}</button></div>`;
  }
  function pilih(m, fokus) {
    if (dipilih) [].concat(dipilih.material).forEach(x => x.emissive.set(0));
    dipilih = m;
    if (!m) { panel.hidden = true; if (typeof tapisLaluan === "function" && kecemasan.visible) tapisLaluan(null); return; }
    [].concat(m.material).forEach(x => x.emissive.copy(kelip).multiplyScalar(0.35));
    const u = m.userData, kls = u.jenis.startsWith("Kelas") && typeof guru !== "undefined"
      ? guru.filter(g => g.kelas && g.kelas.toUpperCase() === u.nama.toUpperCase()) : [];
    panel.innerHTML = `<button type="button" class="tutup" aria-label="Tutup">✕</button><b>${u.nama}</b>
      <div class="muted">${[u.blok, u.blok && "Aras " + u.aras, u.jenis].filter(Boolean).join(" · ")}</div>
      ${kls.length ? `<div>Guru kelas: ${kls.map(g => namaBtn(g.nama)).join(", ")}</div>` : ""}${penyelaras(u.nama)}`;
    panel.hidden = false;
    panel.querySelector(".tutup").onclick = () => pilih(null);
    if (kecemasan.visible && m.userData.blok) { if (tapisLaluan(u)) return togolKecemasan(true); }
    if (fokus) {
      if (u.pandang) tetapAras(9); else if (u.blok) tetapAras(u.aras); // buka bumbung & aras atas supaya bilik kelihatan
      const p = m.getWorldPosition(new THREE.Vector3());
      kawal.target.copy(p); kamera.position.copy(p).add(new THREE.Vector3(...(u.pandang || [10, 22, 26])));
    }
  }
  const sinar = new THREE.Raycaster(), tetikus = new THREE.Vector2();
  let mula0 = null;
  pemapar.domElement.addEventListener("pointerdown", e => mula0 = [e.clientX, e.clientY]);
  pemapar.domElement.addEventListener("pointerup", e => {
    if (!mula0 || Math.hypot(e.clientX - mula0[0], e.clientY - mula0[1]) > 6) return;
    const r = pemapar.domElement.getBoundingClientRect();
    tetikus.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    sinar.setFromCamera(tetikus, kamera);
    const kena = sinar.intersectObjects(bilik.filter(m => m.parent.visible), false)[0];
    pilih(kena ? kena.object : null);
  });

  // Carian bilik
  // Carian: semua padanan (nama atau jenis, cth "kelas", "komputer") diberi garis luar putih bercahaya
  const garisMat = new THREE.LineBasicMaterial({ color: "#ffffff" });
  const cahayaMat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.3, depthTest: false });
  const haloMat = new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.BackSide, transparent: true, opacity: 0.9 }); // garis luar tebal
  let sinaran = [];
  function sinarkan(senarai) {
    sinaran.forEach(o => o.removeFromParent()); sinaran = [];
    for (const m of senarai) {
      const garis = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), garisMat);
      const cahaya = new THREE.Mesh(m.geometry, cahayaMat); cahaya.scale.set(1.08, m.userData.blok ? 1.08 : 1.8, 1.08); cahaya.position.y = m.userData.blok ? 0 : m.geometry.parameters.height * 0.4; // bangunan: liputi bumbung cahaya.renderOrder = 2;
      const halo = new THREE.Mesh(m.geometry, haloMat); halo.scale.copy(cahaya.scale).multiplyScalar(1.1); halo.position.copy(cahaya.position);
      garis.raycast = cahaya.raycast = halo.raycast = () => {}; // tidak menghalang tekan bilik
      m.add(garis, cahaya, halo); sinaran.push(garis, cahaya, halo);
    }
  }
  cari.addEventListener("input", () => {
    const q = cari.value.trim().toLowerCase();
    const jumpa = q ? bilik.filter(b => (b.userData.nama + " " + b.userData.jenis).toLowerCase().includes(q)) : [];
    sinarkan(jumpa);
    if (jumpa.length === 1) { pilih(jumpa[0], true); kamera.position.sub(kawal.target).multiplyScalar(1.6).add(kawal.target); }
    else if (jumpa.length > 1) {
      pilih(null); tetapAras(9); pandangAwal();
      const nama = [...new Set(jumpa.map(b => b.userData.nama))];
      panel.innerHTML = `<button type="button" class="tutup" aria-label="Tutup">✕</button><b>${jumpa.length} tempat ditemui</b>
        <div class="muted">${nama.slice(0, 8).join(", ")}${nama.length > 8 ? ", …" : ""}</div>`;
      panel.hidden = false; panel.querySelector(".tutup").onclick = () => pilih(null);
    }
  });

  function saiz() {
    const w = bekas.clientWidth, h = bekas.clientHeight;
    if (!w || !h) return;
    pemapar.setSize(w, h); kamera.aspect = w / h; kamera.updateProjectionMatrix();
    if (!saiz.siap) { saiz.siap = true; pandangAwal(); }
  }
  // Muatkan seluruh kawasan sekolah (~95 unit lebar) dalam skrin, termasuk telefon menegak
  function pandangAwal() {
    const jarak = 62 / Math.tan(THREE.MathUtils.degToRad(22.5)) / Math.min(1.3, kamera.aspect) * 0.75;
    kawal.target.set(-1, 0, 0);
    kamera.position.set(-1, 0, 0).add(new THREE.Vector3(0.35, 0.75, 0.56).normalize().multiplyScalar(jarak));
  }
  new ResizeObserver(saiz).observe(bekas); saiz();
  pemapar.setAnimationLoop(t => { if (!bekas.offsetParent) return; gerakPanah(t); cahayaMat.opacity = 0.4 + 0.2 * Math.sin(t / 250); haloMat.opacity = 0.75 + 0.25 * Math.sin(t / 250); kawal.update(); pemapar.render(adegan, kamera); }); // henti bila halaman tersorok
  return { senaraiBilik: bilik.map(b => b.userData) };
}
