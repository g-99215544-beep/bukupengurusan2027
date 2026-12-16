import { imej, mutu } from "./kad.js";

export async function simpanGambar(canvas,nama) {
  const fail=await new Promise((ok,gagal)=>canvas.toBlob(b=>b?ok(b):gagal(new Error("PNG")),"image/png"));
  const url=URL.createObjectURL(fail);
  const a=document.createElement("a");
  a.href=url; a.download=nama;
  document.body.append(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

export async function simpanKoleksi(kad,nama) {
  const langit=await imej("seni/langit.webp");
  const kolum=kad.length===1?1:kad.length<=4?2:kad.length<=12?3:4;
  const baris=Math.ceil(kad.length/kolum);
  const k= kolum===1?700:560, t=k*10/7, ruang=32, tepi=52, atas=242;
  const c=document.createElement("canvas");
  c.width=kolum*k+(kolum-1)*ruang+tepi*2;
  c.height=atas+t*baris+(baris-1)*ruang+tepi;
  const g=c.getContext("2d");
  g.drawImage(langit,0,0,c.width,c.height);
  g.textAlign="center";
  g.fillStyle="#ffda80";g.font="600 26px Outfit, sans-serif";
  g.fillText("SK SRI AMAN",c.width/2,57);
  g.fillStyle="#fff5da";g.font="700 55px Cinzel, serif";
  g.fillText("Pek Tugasan 2027",c.width/2,132,c.width-60);
  g.fillStyle="#e1e4ff";g.font="500 34px Outfit, sans-serif";
  g.fillText(nama,c.width/2,193,c.width-80);
  kad.forEach((a,i)=>{
    const y=Math.floor(i/kolum),x=i%kolum;
    const bil=Math.min(kolum,kad.length-y*kolum);
    const ofset=(kolum-bil)*(k+ruang)/2;
    g.drawImage(a,tepi+ofset+x*(k+ruang),atas+y*(t+ruang),k,t);
  });
  await simpanGambar(c,"Pek-Tugasan-SKSA-2027.png");
  c.width=c.height=0;
}

export async function salinSenarai(pek){
  const teks=["Pek Tugasan SK Sri Aman 2027",pek.nama,"",
    ...pek.kad.map((k,i)=>`${i+1}. ${k.tajuk} (${k.bidang}) — ${mutu[k.tahap].nama}`+(k.ajk?" [AJK · Semakan]":"")),
    ...(pek.kad.some(k=>k.ajk)?["","Semak lantikan AJK untuk sesi 2027. Sebahagian carta masih menggunakan data 2026."]:[])].join("\n");
  try { await navigator.clipboard.writeText(teks); }
  catch {
    const t=document.createElement("textarea");
    t.value=teks;t.className="sr";document.body.append(t);t.select();
    try { if(!document.execCommand("copy"))throw new Error("Salin"); }
    finally {t.remove();}
  }
}
