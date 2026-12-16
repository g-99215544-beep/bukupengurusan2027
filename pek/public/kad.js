// Satu lukisan kanvas untuk paparan, kad yang disimpan dan halaman koleksi.
export const mutu = [
  null,
  { nama: "Common", warna: "#d5dfef", muda: "#f3fbff", tengah: "#97a7b9", tua: "#445267" },
  { nama: "Uncommon", warna: "#70efb5", muda: "#baffdc", tengah: "#2cbe88", tua: "#096046" },
  { nama: "Rare", warna: "#78c9ff", muda: "#b3e6ff", tengah: "#4ba8fb", tua: "#164f9a" },
  { nama: "Epic", warna: "#d3a2ff", muda: "#efd0ff", tengah: "#b773f4", tua: "#672592" },
  { nama: "Legendary", warna: "#ffd577", muda: "#fff7a0", tengah: "#ffbc29", tua: "#91450a" },
  // Mythic: satu kad sahaja di sekolah (Guru Besar).
  { nama: "Mythic", warna: "#ff4a4a", muda: "#ffc2b8", tengah: "#e3172e", tua: "#6b0612" },
];

const cache = new Map();
export function kosongkanImej() {
  for (const src of cache.keys()) if (src.startsWith("seni/babak/")) cache.delete(src);
}
export function imej(sumber) {
  if (!cache.has(sumber)) {
    cache.set(sumber, new Promise((ok, gagal) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = () => { cache.delete(sumber); gagal(new Error("Gambar tidak dapat dimuatkan")); };
      img.src = sumber;
    }));
  }
  return cache.get(sumber);
}

export function permata(tahap) {
  const t = mutu[tahap];
  // Potongan batu permata bersegi pada legenda tahap.
  const tag = document.createElement("span");
  tag.className = "mutu";
  tag.style.setProperty("--warna", t.warna);
  tag.innerHTML = `<svg viewBox="0 0 26 30" aria-hidden="true">
    <path fill="${t.tua}" d="M13 0 25 9 23 21 13 30 3 21 1 9Z"/>
    <path fill="${t.tengah}" d="M13 1 24 9 22 20 13 28 4 20 2 9Z"/>
    <path fill="${t.muda}" d="M13 1 14 7 7 11 2 9Z"/>
    <path fill="${t.warna}" d="M13 1 24 9 18 11 14 7Z"/>
    <path fill="#fff" opacity=".86" d="M2 9 7 11 6 18 4 20Z"/>
    <path fill="${t.tua}" opacity=".76" d="M24 9 18 11 19 18 22 20Z"/>
    <path fill="${t.tua}" opacity=".5" d="M4 20 12 21 13 28Z"/>
    <path fill="${t.muda}" d="M11 8 18 11 19 18 12 21 6 18 7 11Z" opacity=".5"/>
    <path fill="white" d="m8 5 .9 3.1L12 9l-3.1.9L8 13l-.9-3.1L4 9l3.1-.9Z"/>
  </svg>${t.nama}`;
  return tag;
}

function kanvas(w, h, skala = 1) {
  const c = document.createElement("canvas");
  c.width = w * skala; c.height = h * skala;
  const ctx = c.getContext("2d");
  ctx.scale(skala, skala);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  return ctx;
}

function gradasi(ctx, x, y, w, h, warna) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  warna.forEach((c,i) => g.addColorStop(i/(warna.length-1), c));
  return g;
}

function kotak(ctx, x, y, w, h, r, warna, garis, tebal = 1) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (warna) { ctx.fillStyle = warna; ctx.fill(); }
  if (garis) { ctx.lineWidth = tebal; ctx.strokeStyle = garis; ctx.stroke(); }
}

function bintang(ctx, x, y, r, warna, sisi = 5) {
  ctx.fillStyle = warna;
  ctx.beginPath();
  for (let i = 0; i < sisi * 2; i++) {
    const a = Math.PI * i / sisi;
    const d = i % 2 ? r * (sisi === 5 ? .49 : .29) : r;
    ctx.lineTo(x + Math.sin(a)*d, y - Math.cos(a)*d);
  }
  ctx.closePath(); ctx.fill();
}

function teks(ctx, label, x, y, saiz, berat, warna, lebar, tinggi = 1, fon = "Outfit") {
  let baris;
  while (saiz > 13) {
    ctx.font = berat + " " + saiz + "px " + fon + ", sans-serif";
    baris = [];
    for (const kata of label.split(" ")) {
      const l = baris.length - 1;
      const baru = (baris[l] || "") + " " + kata;
      if (l < 0 || ctx.measureText(baru).width > lebar) baris.push(kata);
      else baris[l] = baru;
    }
    if (baris.length <= tinggi && baris.every(s => ctx.measureText(s).width <= lebar)) {
      // Elakkan satu perkataan terpencil pada baris terakhir.
      if (baris.length > 1) {
        const a = baris.length-2, b = a+1;
        let kata = baris[a].split(" ");
        while(kata.length>1 && ctx.measureText(baris[b]).width < lebar*.42) {
          const pindah = kata[kata.length-1]+" "+baris[b];
          if (ctx.measureText(pindah).width > lebar) break;
          baris[b] = pindah; kata.pop(); baris[a] = kata.join(" ");
        }
      }
      break;
    }
    saiz--;
  }
  ctx.fillStyle = warna;
  baris.forEach((s,i) => ctx.fillText(s,x,y+(i-(baris.length-1)/2)*saiz*1.15,lebar));
}

function lambang(ctx,img,x,y,w) {
  ctx.save();
  ctx.translate(x-w/2, y-w/2); ctx.scale(w/100,w/100);
  ctx.beginPath();
  ctx.moveTo(28,4.5); ctx.lineTo(72,4.5); ctx.quadraticCurveTo(77,17,89.5,18);
  ctx.lineTo(89.5,66); ctx.bezierCurveTo(89,88,64,79,50,97);
  ctx.bezierCurveTo(36,79,10,88,10,66); ctx.lineTo(10,18);
  ctx.quadraticCurveTo(24,16,28,4.5);
  ctx.clip(); ctx.drawImage(img,0,0,100,100); ctx.restore();
}

function bingkai(ctx, t, belakang = false) {
  const logam = gradasi(ctx,0,0,620,905,[t.tua,t.tengah,t.muda,"#fff",t.tengah,t.tua,t.tengah,t.muda,t.tengah,t.tua]);
  const kertas = gradasi(ctx,0,80,350,880,["#fffef2","#fff8e6","#fff5d9","#fff9e8"]);
  kotak(ctx,2,2,696,996,35,logam,t.muda,3);
  kotak(ctx,13,13,674,974,27,null,t.tua,3);
  kotak(ctx,18,18,664,964,23,belakang ? "#16143f" : kertas,t.muda,4);
  kotak(ctx,28,28,644,944,17,null,belakang ? "#d9a85c" : t.tua+"77",1.5);
  for (const [x,y] of [[35,35],[665,35],[35,965],[665,965]]) {
    bintang(ctx,x,y,16,t.tua,4);
    bintang(ctx,x,y,10,t.muda,4);
  }
  for (const y of [9,991]) {
    bintang(ctx,350,y,8,"#fffbe3",4);
    for (const s of [-1,1]) bintang(ctx,350+s*24,y,4,"#fffbe3",4);
  }
}

export async function lukisKad(kad) {
  const [foto,logo] = await Promise.all([imej(kad.gambar), imej("seni/sksa.webp"), document.fonts.ready]);
  const ctx = kanvas(700,1000,1.2);
  const t = mutu[kad.tahap];
  bingkai(ctx,t);
  const dakwat = "#251e30";
  const jalur = gradasi(ctx,35,0,630,64,[t.tua,t.tua,t.tua,t.tua+"ee"]);
  bintang(ctx,65,65,17,t.tua,4);
  bintang(ctx,65,65,9,t.tengah,4);
  ctx.textAlign = "left";
  teks(ctx,t.nama.toUpperCase(),91,66,25,720,t.tua,270);
  ctx.textAlign = "center";
  if(kad.ajk) {
    kotak(ctx,252,45,192,42,10,"#3c3150","#dbb77a",2);
    teks(ctx,"AJK · SEMAKAN",348,67,21,680,"#ffe5a8",177);
  }
  const panjang = kad.tahap*35+22;
  kotak(ctx,650-panjang,44,panjang,44,22,"#272548",t.tengah,2);
  for (let i=0;i<kad.tahap;i++) bintang(ctx,650-panjang+28.5+35*i,66,15.2,"#ffdb6c");
  // Pastikan kelas dan nama subjek tidak terpisah pada penghujung baris.
  const potong = kad.tajuk.match(/^(Penolong Guru Kelas|(?:Ketua|Setiausaha|AJK) Panitia|Penolong Penyelaras|Penolong Setiausaha|Setiausaha Mesyuarat|Jurulatih) (.+)$/);
  ctx.font = "720 44px Outfit";
  if (potong && ctx.measureText(kad.tajuk).width > 589) {
    teks(ctx,potong[1],350,112,38,720,dakwat,588);
    teks(ctx,potong[2],350,155,38,710,dakwat,588);
  } else {
    teks(ctx,kad.tajuk,350,135,42,720,dakwat,588,2);
  }
  ctx.save();
  kotak(ctx,44,191,612,404,13,t.tengah);
  ctx.clip();
  ctx.drawImage(foto,43,190,614,406);
  ctx.restore();
  kotak(ctx,44,191,612,404,13,null,t.tua,4);
  if(kad.tahap >= 5) {
    const mitos = kad.tahap === 6;
    kotak(ctx,49,196,602,394,10,null,mitos?"#ffd9cf":"#fff8bc",mitos?3:2);
    for (const [x,y,r] of [[58,205,19],[640,579,24],[603,583,9],[634,214,10],[67,556,13]]) {
      ctx.shadowColor = mitos?"#ff2b2b":"#ffb92c"; ctx.shadowBlur = mitos?11:7;
      bintang(ctx,x,y,r,mitos?"#ffe2d6":"#fff9c5",4);
    }
    ctx.shadowBlur=0;
  }
  kotak(ctx,43,608,614,58,9,jalur);
  teks(ctx,kad.bidang.toUpperCase(),350,639,26,650,"#fffdf3",509);
  for(const x of [72,628]) bintang(ctx,x,637,11,t.muda,4);
  teks(ctx,kad.ringkasan,350,767,32,450,"#3d3741",565,4);
  const garis = gradasi(ctx,53,0,594,0,[t.tua+"30",t.tua+"aa",t.tua+"30"]);
  kotak(ctx,52,873,596,2,1,garis);
  bintang(ctx,350,874,14,t.tua,4); bintang(ctx,350,874,8,t.muda,4);
  lambang(ctx,logo,83,920,61);
  ctx.textAlign="left";
  teks(ctx,"SK Sri Aman",121,921,27,650,dakwat,230);
  ctx.textAlign="right";
  teks(ctx,"Edisi 2027",637,921,24,550,t.tua,260);
  ctx.canvas.setAttribute("role","img");
  ctx.canvas.setAttribute("aria-label",[kad.tajuk,kad.bidang,t.nama,kad.ringkasan].join(". ")+(kad.ajk?" AJK untuk semakan.":""));
  return ctx.canvas;
}

export async function belakangKad() {
  const foto=await imej("seni/belakang-ungu.webp");
  const ctx=kanvas(700,1000,1.2);
  kotak(ctx,0,0,700,1000,35,"#121344");
  ctx.clip();
  ctx.drawImage(foto,0,0,700,1000);
  ctx.canvas.setAttribute("role","img");
  ctx.canvas.setAttribute("aria-label","Belakang kad SK Sri Aman");
  return ctx.canvas;
}
