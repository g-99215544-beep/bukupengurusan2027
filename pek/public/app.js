import { sediakanKoyak } from "./koyak.js";
import { sinaran, hentiSinar } from "./sinar.js";
import { mutu, permata, imej, lukisKad, belakangKad, kosongkanImej } from "./kad.js";
import { hias, gerak, tunggu, condong, bunyi, sediaBunyi, suisBunyi, letup, hentiKesan, pegun } from "./kesan.js";
import { simpanGambar, simpanKoleksi, salinSenarai } from "./simpan.js";

const $ = id => document.getElementById(id);
const klik = (id, fn) => $(id).addEventListener("click", fn);
const isi = (id, teks) => $(id).textContent = teks;
const namaPaparan = n => n.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase())
  .replace(/\b(Bin|Binti|Bt)\b/g, s => s.toLowerCase());
const digit = $("digit"), pertama = $("nama-pertama"), butang = $("semak");

// Pek diterbitkan sebagai fail statik (pek/terbit.py). Nama fail ialah cincangan
// SHA-256 bagi garam + 4 digit, jadi tiada pelayan diperlukan.
const BUANG = new Set(["BIN","BINTI","BT","B","A","L","P","AL","AP"]);
const kataPertama = n => (n.toUpperCase().match(/[A-Z]+/g) || []).find(w => !BUANG.has(w)) || "";
async function cariPek(pin, nama, signal) {
  const ambil = u => fetch(u, {cache:"no-store", credentials:"omit", signal});
  const indeks = await ambil("p/indeks.json");
  if (!indeks.ok) throw new Error("indeks");
  const {garam} = await indeks.json();
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(garam + pin));
  const nama16 = [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2,"0")).join("").slice(0,20);
  const fail = await ambil("p/" + nama16 + ".json");
  if (fail.status === 404) return {ok:false, jawapan:{ralat:"tiada"}};
  if (!fail.ok) throw new Error("pek");
  let calon = await fail.json();
  if (calon.length > 1) {
    if (!nama) return {ok:false, jawapan:{ralat:"nama"}};
    calon = calon.filter(c => kataPertama(c.nama) === kataPertama(nama));
  }
  if (calon.length !== 1) return {ok:false, jawapan:{ralat:"tiada"}};
  if (!calon[0].kad.length) return {ok:false, jawapan:{ralat:"kosong"}};
  return {ok:true, jawapan:calon[0]};
}
let pek, muka = [], belakang, giliran = 0, pilihan = 0, sibuk = false, sesi = 0;
let pemasaPesan, pemasaKod, proses;

function skrin(id, fokus) {
  document.body.dataset.skrin = id;
  document.querySelectorAll(".skrin").forEach(s => s.hidden = s.id !== id);
  $("kaki").hidden = id !== "masuk";
  $("keluar").hidden = id === "masuk";
  $("panduan").hidden = id !== "masuk" && id !== "koleksi";
  $("pesan").hidden = true;
  window.scrollTo({top:0,behavior:"instant"});
  if (fokus) $(fokus).focus({preventScroll:true});
}

function ralat(teks="", sasaran=digit) {
  isi("ralat",teks);
  $("ralat").hidden = !teks;
  digit.removeAttribute("aria-invalid");
  pertama.removeAttribute("aria-invalid");
  if (!teks) return;
  sasaran.setAttribute("aria-invalid","true");
  sasaran.focus(); sasaran.select?.();
  gerak(sasaran === digit ? $("petak") : pertama, [0,-5,4,-2,0].map(x=>({transform:"translateX("+x+"px)"})),280);
}

function petak(paparAkhir=false) {
  clearTimeout(pemasaKod);
  [...$("petak").children].forEach((el,i) => {
    el.textContent = !digit.value[i] ? "" : paparAkhir && i === digit.value.length-1 ? digit.value[i] : "•";
    el.classList.toggle("aktif", i === Math.min(3,digit.selectionStart ?? digit.value.length));
  });
  if (paparAkhir) pemasaKod = setTimeout(()=>petak(),550);
}

function resetNama() {
  $("nama-sama").hidden=true;
  pertama.value="";
}
digit.addEventListener("input",e => {
  digit.value = digit.value.replace(/[^0-9]/g,"").slice(0,4);
  ralat(); resetNama(); petak(!e.inputType?.startsWith("delete"));
});
digit.addEventListener("paste",e => {
  const teks = e.clipboardData?.getData("text")?.trim();
  if (!teks) return;
  e.preventDefault();
  if (!/^[0-9]{4}$/.test(teks)) return ralat("Tampal empat digit terakhir sahaja.");
  digit.value=teks; resetNama(); ralat(); petak();
});
for(const acara of ["focus","blur","click","select"]) digit.addEventListener(acara,()=>petak());
digit.addEventListener("keyup",e=>{ if(e.key.startsWith("Arrow"))petak(); });
pertama.addEventListener("input",()=>ralat());

function sibukSemak(aktif) {
  butang.disabled=aktif; digit.readOnly=aktif; pertama.readOnly=aktif;
  butang.querySelector("span").textContent=aktif?"Menyemak…":"Buka pek saya";
  $("pintu").setAttribute("aria-busy",String(aktif));
}

$("pintu").addEventListener("submit", async e=>{
  e.preventDefault();
  if(butang.disabled)return;
  if(!/^[0-9]{4}$/.test(digit.value)) return ralat("Masukkan empat digit terakhir IC cikgu.");
  if(!$("nama-sama").hidden && !pertama.value.trim()) return ralat("Masukkan nama pertama cikgu.",pertama);
  const s = ++sesi;
  sediaBunyi(); ralat(); petak(); sibukSemak(true);
  const data = {digit:digit.value,nama:pertama.value.trim()};
  if(document.activeElement instanceof HTMLElement) document.activeElement.blur();
  proses = new AbortController();
  const had = setTimeout(()=>proses?.abort(),12000);
  try {
    const {ok,jawapan}=await cariPek(data.digit,data.nama,proses.signal);
    const result={ok};
    if (s !== sesi) return;
    if (!result.ok) {
      sibukSemak(false);
      if(jawapan.ralat==="nama"){
        $("nama-sama").hidden=false;
        pertama.focus();
        return;
      }
      const salahNama = !$("nama-sama").hidden;
      const mesej = {
        had:"Cubaan terlalu kerap. Cuba lagi dalam "+jawapan.saat+" saat.",
        format:"Masukkan empat digit terakhir IC cikgu.",
        kosong:"Tiada tugasan disenaraikan. Sila hubungi pentadbir sekolah.",
        tiada:salahNama?"Nama dan kod tidak sepadan. Semak ejaan nama pertama.":"Kod tidak ditemui. Semak empat digit terakhir IC cikgu."
      };
      return ralat(mesej[jawapan.ralat] || "Pek belum dapat dibuka. Sila cuba lagi.",salahNama?pertama:digit);
    }
    pek=jawapan;
    // Muat hanya gambar dalam pek yang telah dipadankan.
    butang.querySelector("span").textContent="Menyediakan pek…";
    await Promise.all([...[400,500,600,700].map(w=>document.fonts.load(w+" 44px Outfit")),document.fonts.load('700 56px Cinzel'),imej("seni/sksa.webp")]);
    if(s !== sesi)return;
    const [lukisan,corak]=await Promise.all([Promise.all(pek.kad.map(k=>lukisKad(k))),belakangKad()]);
    if(s !== sesi)return;
    muka=lukisan; belakang=corak;
    digit.value=""; resetNama(); petak(); bunyi("sedia"); sedia();
  } catch {
    if(s !== sesi)return;
    const msg = pek ? "Gambar kad belum dapat dimuatkan. Cuba lagi." : "Pek belum dapat dimuatkan. Semak sambungan internet dan cuba lagi.";
    pek=null; sibukSemak(false); ralat(msg);
  } finally {
    clearTimeout(had);
    if(s === sesi){sibukSemak(false);proses=null;}
  }
});

const koyak=$("koyak");
const bolehKoyak=()=>!sibuk && Boolean(pek) && !$("sedia").hidden && !document.querySelector("dialog[open]");
const pembalut=sediakanKoyak(koyak,bolehKoyak,buka);

function sedia(){
  sibuk=false;giliran=0;terbuka=false;
  hentiKesan();hentiSinar();pembalut.reset();buangDalamPek();
  const paparan=new Map(pek.kad.map((k,i)=>[k,muka[i]]));
  pek.kad=kocok(pek.kad);
  muka=pek.kad.map(k=>paparan.get(k));
  koyak.disabled=$("buka").disabled=false;
  $("kad-semasa").replaceChildren();$("kad-bawah").replaceChildren();$("tabur").replaceChildren();$("album").replaceChildren();
  isi("pemilik",namaPaparan(pek.nama));
  skrin("sedia","pemilik");
  // Dek kad diletak dalam pek sejak awal, jadi koyakan kecil pun menampakkan kad di dalam.
  const s=sesi;srcBelakang=null;
  setTimeout(()=>{if(s===sesi&&!koyak.querySelector(".kad-tabur"))isiDek();},700);
}

async function buka(gerakan){
  if(!bolehKoyak())return;
  const s=sesi;
  sibuk=true;
  sediaBunyi();
  koyak.disabled=$("buka").disabled=true;
  await tabur(pembalut.koyakkan(gerakan));
  if(s!==sesi||$("dedah").hidden)return;
  // Kad atas dek diganti dengan kad sebenar pada bingkai yang sama, tanpa lompatan.
  const t=tunjukKad(0);
  requestAnimationFrame(()=>$("tabur").replaceChildren());
  await t;
}

// Selepas pek dikoyak: pembalut dicabut habis, dek kad tertutup tinggal di tempat pek,
// berkembang menjadi kipas (supaya jumlah kad kelihatan), kemudian berkumpul semula.
// Kad berada dalam lapisan tetap supaya pertukaran skrin tidak memutuskan gerakan.
const kotak=el=>{const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width};};
// Senarai fungsi transform yang sama pada setiap keadaan supaya pelayar
// menginterpolasi setiap nilai secara terus (tanpa penguraian matriks yang tersentak).
const T=(x,y,r,k)=>`translate(${x}px,${y}px) rotate(${r}deg) scale(${k})`;
function letak(el,k){
  Object.assign(el.style,{left:k.x-k.w/2+"px",top:k.y-k.w/.7/2+"px",width:k.w+"px",height:k.w/.7+"px"});
}
let srcBelakang=null;
const buangDalamPek=()=>koyak.querySelectorAll(".kad-tabur").forEach(e=>e.remove());
function isiDek(){
  const n=muka.length,kad=[];
  // Satu imej belakang dikongsi oleh semua kad; lebih ringan daripada banyak kanvas.
  const src=srcBelakang??=belakang.toDataURL("image/webp",.92);
  for(let j=0;j<n;j++){
    const el=document.createElement("span"),img=new Image();
    img.src=src;img.alt="";img.draggable=false;
    el.className="kad-tabur dalam-pek";el.style.transform=T(0,-(n-1-j)*.6,0,1);
    el.append(img);kad.push(el);
  }
  koyak.prepend(...kad);
  return kad;
}
async function tabur(koyakan){
  const s=sesi,n=muka.length,wadah=$("tabur");
  const ada=[...koyak.querySelectorAll(".kad-tabur")],kad=ada.length?ada:isiDek();
  await kad[0].firstChild.decode().catch(()=>{});
  const badan=await koyakan;
  if(s!==sesi)return buangDalamPek();
  // Pembalut dan hiasan pentas hilang sepenuhnya dahulu; dek tidak bergerak.
  const hias=[...document.querySelectorAll("#pentas-pek .aura,#pentas-pek .orbit,#pentas-pek .percikan")];
  await Promise.all([
    badan&&gerak(badan,[{opacity:1},{transform:"translateY(45%)",opacity:0}],
      420,{fill:"forwards",easing:"cubic-bezier(.5,0,.75,.4)"}),
    ...hias.map(el=>gerak(el,[{opacity:getComputedStyle(el).opacity},{opacity:0}],380,{fill:"forwards"}))
  ]);
  await tunggu(260);
  if(s!==sesi)return buangDalamPek();
  const dalam=kotak(kad.at(-1));
  kunciKad(true);
  $("kad-semasa").replaceChildren();$("kad-bawah").hidden=true;
  skrin("dedah","kedudukan");
  hias.forEach(el=>el.getAnimations().forEach(a=>a.cancel()));
  isi("kedudukan",n+" kad tugasan");
  isi("pengumuman","Cikgu menerima "+n+" kad tugasan.");
  arahanKad("Menyusun kad","tukar","");
  // Pindahkan kad ke lapisan tetap, diasaskan pada kotak dek, tanpa perubahan visual.
  const dek=kotak($("dek")),tinggi=dek.w/.7,nisbah=dalam.w/dek.w;
  const asal=kad.map((el,j)=>T(dalam.x-dek.x,dalam.y-dek.y-(n-1-j)*.6,0,nisbah));
  const luas=Math.min(innerWidth*.3,260),langkah=Math.min(9,80/Math.max(n-1,1));
  const kipas=kad.map((el,j)=>{
    const t=n>1?j/(n-1)*2-1:0;
    return T(t*luas,(t*t*.09-.04)*tinggi,t*langkah*(n-1)/2,.6);
  });
  const susun=kad.map((el,j)=>T(0,0,j===n-1?0:(j%3-1)*1.2,1));
  kad.forEach((el,j)=>{el.classList.remove("dalam-pek");letak(el,dek);el.style.transform=asal[j];wadah.append(el);});
  const pindah=(dari,ke,ms,lengkung)=>Promise.all(kad.map((el,j)=>{
    el.style.transform=ke[j];
    return gerak(el,[{transform:dari[j]},{transform:ke[j]}],ms,{easing:lengkung});
  }));
  await pindah(asal,kipas,680,"cubic-bezier(.33,0,.15,1)");
  await tunggu(450);
  if(s!==sesi)return wadah.replaceChildren();
  // Masuk semula menjadi dek; kad atas betul-betul di tempat kad semasa.
  await pindah(kipas,susun,560,"cubic-bezier(.55,0,.2,1)");
}
klik("koyak",()=>buka());klik("buka",()=>buka());

function leret(node, fungsi, tunjuk) {
  let mula, sudahDileret=false;
  // Pelayar turut menghantar click selepas pointerup. Satu leretan hanya membuka satu kad.
  node.addEventListener("click",e=>{
    if(sudahDileret && e.detail>0){
      e.preventDefault();e.stopImmediatePropagation();
    }
    sudahDileret=false;
  },true);
  node.addEventListener("pointerdown",e=>{
    sudahDileret=false;
    if(sibuk||e.button!==0||!e.isPrimary)return;
    mula={x:e.clientX,y:e.clientY,id:e.pointerId};
    node.setPointerCapture(e.pointerId);
    if(node===koyak)sediaBunyi();
  });
  node.addEventListener("pointermove",e=>{
    if(mula?.id!==e.pointerId)return;
    const nisbah=Math.max(-1,Math.min(1,(e.clientX-mula.x)/node.offsetWidth));
    tunjuk(nisbah);
  });
  node.addEventListener("pointercancel",()=>{mula=null;tunjuk(0);});
  node.addEventListener("pointerup",e=>{
    if(mula?.id!==e.pointerId)return;
    const x=e.clientX-mula.x,y=e.clientY-mula.y;
    mula=null;
    if(Math.abs(x)>node.offsetWidth*.21 && Math.abs(x)>Math.abs(y)){
      sudahDileret=true;
      fungsi();
    }
    else tunjuk(0);
  });
}
function kecilkan(asal) {
  const c=asal.cloneNode(false);
  c.width=420; c.height=600;
  const ctx=c.getContext("2d");
  ctx.imageSmoothingQuality="high";
  ctx.drawImage(asal,0,0,c.width,c.height);
  return c;
}

function kadDOM(i, bolehBalik=true, tutup=false){
  const el=document.createElement("span");
  el.className="hologram"+(!tutup && pek.kad[i].tahap>=5 && bolehBalik?" legenda":"")
    +(!tutup && pek.kad[i].tahap===6 && bolehBalik?" mitos":"");
  const sisi=(nama,c)=>{
    const muka=document.createElement("span");
    muka.className="kertas "+nama;
    muka.append(bolehBalik ? c : kecilkan(c));el.append(muka);
  };
  if(tutup)el.classList.add("terbalik");
  else sisi("depan",muka[i]);
  if(bolehBalik)sisi("belakang",belakang);
  return el;
}

let terbuka = false;

// Satu salinan belakang kad untuk timbunan; kanvas yang sama tidak boleh berada di dua tempat.
function kadBawah(i){
  const b=$("kad-bawah");
  b.hidden=i>=muka.length-1;
  if(b.hidden||b.firstElementChild)return;
  const el=document.createElement("span"),sisi=document.createElement("span"),c=belakang.cloneNode(false);
  c.getContext("2d").drawImage(belakang,0,0);
  el.className="hologram terbalik";sisi.className="kertas belakang";
  sisi.append(c);el.append(sisi);b.append(el);
}

// Kocok Fisher–Yates. Arahan, pemilik dan tahap kad tidak pernah diubah.
function kocok(asal){
  if(asal.length<2)return [...asal];
  let salinan;
  const pelbagai = asal.length>3 && asal.some(k=>k.tahap!==asal[0].tahap);
  for(let p=0;p<20;p++){
    salinan=[...asal];
    for(let i=salinan.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [salinan[i],salinan[j]]=[salinan[j],salinan[i]];
    }
    if(salinan.every((k,i)=>k===asal[i]))continue;
    if(!pelbagai)return salinan;
    const naik=salinan.some((k,i)=>i>0&&k.tahap>salinan[i-1].tahap);
    const turun=salinan.some((k,i)=>i>0&&k.tahap<salinan[i-1].tahap);
    if(naik&&turun)return salinan;
  }
  return salinan;
}

function kunciKad(aktif){
  sibuk=aktif;
  for(const id of ["kad-semasa","maju"])$(id).setAttribute("aria-disabled",String(aktif));
}

function arahanKad(arah,ikon,tip) {
  $("maju").querySelector("span").textContent=arah;
  $("maju").querySelector("use").setAttribute("href","#i-"+ikon);
  $("kad-semasa").setAttribute("aria-label",arah);
  isi("tip-kad",tip);
}

async function tunjukKad(i){
  const s=sesi;
  kunciKad(true);terbuka=false;giliran=i;
  hentiKesan();hentiSinar();
  const btn=$("kad-semasa"),kad=kadDOM(i,true,true);
  const dek=$("dek");
  dek.removeAttribute("data-tahap");
  dek.style.setProperty("--warna","#7894ff");
  btn.replaceChildren(kad);
  btn.classList.toggle("akhir",i===muka.length-1);
  kadBawah(i);
  isi("kedudukan","Kad misteri");
  $("kedudukan").removeAttribute("style");
  isi("pengumuman","Kad tertutup. Ketik untuk membalikkan kad.");
  arahanKad("Balikkan kad","tukar","Ketik kad untuk melihat tugasan");
  // Kad sudah berada dalam dek (selepas tabur), jadi ia hanya diluruskan.
  await gerak(kad,[{transform:"rotate(1.2deg)"},{transform:"none"}],160);
  // Kad terus dibalikkan sebaik muncul; cikgu hanya perlu leret untuk kad seterusnya.
  if(s===sesi&&!$("dedah").hidden)await bukaMuka();
}

async function bukaMuka(){
  const s=sesi;
  kunciKad(true);sediaBunyi();bunyi("selak");
  const i=giliran,k=pek.kad[i],t=mutu[k.tahap],btn=$("kad-semasa");
  const el=btn.firstElementChild;
  // Paparan pertama dan tempoh pusingan ini sama untuk semua tahap.
  await gerak(el,[
    {transform:getComputedStyle(el).transform},
    {transform:"translateY(-2%) rotateZ(-2deg) rotateY(-9deg) scale(.96)",offset:.31},
    {transform:"rotateY(90deg) scale(.99)"}
  ],320,{easing:"cubic-bezier(.39,.18,.64,.78)"});
  if(s!==sesi||$("dedah").hidden)return;
  // Tukar muka tepat pada tepi putaran. Hanya satu muka dilukis pada satu masa.
  const kad=kadDOM(i,true);
  btn.replaceChildren(kad);
  const dek=$("dek");
  const akhir=i===muka.length-1;
  if(k.tahap>=4&&!pegun())kad.classList.add("tertahan");
  const cahaya=sinaran(btn,t,k.tahap,()=>{
    if(s!==sesi)return;
    terbuka=true;
    kad.classList.remove("tertahan");
    dek.dataset.tahap=String(k.tahap);
    dek.style.setProperty("--warna",t.warna);
    isi("kedudukan",t.nama);
    $("kedudukan").style.color=t.warna;
    isi("pengumuman",muka[i].getAttribute("aria-label"));
    arahanKad(akhir?"Lihat koleksi":"Kad seterusnya",akhir?"koleksi":"seterusnya",
      akhir?"Semua kad telah dibuka":"Ketik kad atau leret ke kiri");
  });
  const puncak=[0,1.015,1.024,1.04,1.054,1.07,1.1][k.tahap];
  await gerak(kad,[
    {transform:"rotateY(-90deg) scale(.99)"},
    {transform:"rotateY(8deg) rotateZ(-1.2deg) scale("+puncak+")",offset:.67},
    {transform:"rotateY(0deg) scale(1)"}
  ],[0,350,390,440,530,650,820][k.tahap],{easing:"cubic-bezier(.18,.67,.33,1)"});
  await cahaya;
  if(s===sesi)kunciKad(false);
}

async function maju(){
  if(sibuk||!pek||$("dedah").hidden)return;
  if(!terbuka)return bukaMuka();
  const s=sesi,akhir=giliran===muka.length-1;
  kunciKad(true);
  sediaBunyi();bunyi("selak");hentiKesan();hentiSinar();
  const sekarang=$("kad-semasa").firstElementChild;
  await gerak(sekarang,[
    {transform:getComputedStyle(sekarang).transform},
    {transform:"translateX(-84%) rotate(-14deg) scale(.9)",opacity:0}
  ],265,{easing:"ease-in",fill:akhir?"forwards":"none"});
  if(s!==sesi)return;
  if(akhir){kunciKad(false);return koleksi(true);}
  await tunjukKad(giliran+1);
}
klik("kad-semasa",maju);klik("maju",maju);
leret($("kad-semasa"),maju,n=>{
  const el=$("kad-semasa").firstElementChild;
  if(el&&!pegun())el.style.transform=n?"translateX("+n*25+"%) rotate("+n*8+"deg)":"";
});
condong($("kad-semasa"),()=>$("kad-semasa").firstElementChild);
condong($("masuk").querySelector(".pentas"),()=>$("balut"));

function koleksi(susun=false) {
  if(sibuk||!pek)return;
  hentiKesan();hentiSinar();bunyi("koleksi");
  isi("nama-koleksi",namaPaparan(pek.nama));
  const jenis=[...new Set(pek.kad.map(k=>k.bidang))];
  const bilAJK=pek.kad.filter(k=>k.ajk).length;
  const statistik=$("stat"),tapis=$("tapis"),album=$("album");
  const tinggi=Math.max(...pek.kad.map(k=>k.tahap));
  statistik.replaceChildren(muka.length+" kad",document.createElement("i"),jenis.length+" bidang",
    document.createElement("i"),permata(tinggi));
  statistik.lastElementChild.title="Tahap tertinggi dalam pek";
  tapis.replaceChildren();album.replaceChildren();
  for(const i of pek.kad.keys()){
    const k=pek.kad[i],btn=document.createElement("button");
    btn.className="kecil-kad";btn.type="button";btn.dataset.bidang=k.bidang;btn.dataset.tahap=k.tahap;
    btn.dataset.ajk=String(Boolean(k.ajk));
    btn.setAttribute("aria-label",muka[i].getAttribute("aria-label"));
    btn.append(kadDOM(i,false));
    btn.addEventListener("click",()=>besar(i));
    album.append(btn);
  }
  const semak="AJK · Semakan";
  for (const bidang of ["Semua",...jenis,...(bilAJK?[semak]:[])]) {
    const btn=document.createElement("button");
    const jumlah=bidang==="Semua"?muka.length:bidang===semak?bilAJK:pek.kad.filter(k=>k.bidang===bidang).length;
    if(bidang===semak)btn.className="semak-ajk";
    btn.type="button";btn.textContent=bidang+" ("+jumlah+")";
    btn.setAttribute("aria-pressed",String(bidang==="Semua"));
    btn.addEventListener("click",()=>{
      for(const a of tapis.children)a.setAttribute("aria-pressed",String(btn===a));
      for(const kad of album.children)kad.hidden=bidang===semak?
        kad.dataset.ajk!=="true":bidang!=="Semua"&&bidang!==kad.dataset.bidang;
    });
    tapis.append(btn);
  }
  tapis.hidden=jenis.length===1 && !bilAJK;
  $("nota-ajk").hidden=!bilAJK;
  skrin("koleksi","tajuk-koleksi");letup($("nama-koleksi"),mutu[tinggi].warna,80);
  if(susun)susunPaparan(album);
}

// Selepas kad akhir: semua kad terbang dari tengah skrin ke tempat masing-masing, satu demi satu.
function susunPaparan(album){
  if(pegun())return;
  // Tatal supaya baris pertama kad kelihatan semasa ia bersusun; tajuk masih separa nampak.
  scrollTo({top:Math.max(0,album.getBoundingClientRect().top+scrollY-innerHeight*.3),behavior:"instant"});
  const cx=innerWidth/2,cy=innerHeight/2;
  [...album.children].forEach((el,j)=>{
    const r=el.getBoundingClientRect();
    const dx=cx-(r.left+r.width/2),dy=cy-(r.top+r.height/2);
    gerak(el,[
      {transform:`translate(${dx}px,${dy}px) rotate(${(j%2?1:-1)*8}deg) scale(.55)`,opacity:0},
      {transform:`translate(${dx*.12}px,${dy*.12}px) rotate(${(j%2?1:-1)*2}deg) scale(1.05)`,opacity:1,offset:.75},
      {transform:"none",opacity:1}
    ],560,{delay:180+j*110,fill:"backwards",easing:"cubic-bezier(.25,.8,.3,1)"});
  });
}
klik("ulang",sedia);

function besar(i) {
  pilihan=i;
  $("kad-besar").replaceChildren(kadDOM(i));
  const k=pek.kad[i], ajk=k.ajk;
  $("asal-ajk").hidden=!ajk;
  isi("asal-ajk",ajk?[ajk.jawatan,ajk.jk,k.utama?"Turut disenaraikan dalam tugas 2027":"Untuk semakan 2027"].join(" · "):"");
  $("butiran").setAttribute("aria-label",muka[i].getAttribute("aria-label"));
  $("butiran").showModal();
}
async function balik(){
  const kad=$("kad-besar").firstElementChild;
  if(!kad||kad.dataset.pusing)return;
  kad.dataset.pusing="1";
  bunyi("selak");
  await gerak(kad,[{transform:"rotateY(0)"},{transform:"rotateY(90deg)"}],235,{easing:"ease-in"});
  if(!kad.isConnected)return;
  kad.classList.toggle("terbalik");
  await gerak(kad,[{transform:"rotateY(-90deg)"},{transform:"rotateY(0)"}],285,{easing:"ease-out"});
  delete kad.dataset.pusing;
}
klik("kad-besar",balik);klik("balik",balik);
function maklum(teks){
  clearTimeout(pemasaPesan);
  const el=$("pesan");
  const d=document.querySelector("dialog[open]");
  (d||document.body).append(el);
  el.textContent=teks;el.hidden=false;
  pemasaPesan=setTimeout(()=>el.hidden=true,3400);
}
function muatTurun(id,fn){
  klik(id,async ()=>{
    $(id).disabled=true;
    try{await fn();}
    catch{maklum("Gagal menyimpan gambar. Sila cuba lagi.");}
    finally{$(id).disabled=false;}
  });
}
muatTurun("simpan-kad",()=>simpanGambar(muka[pilihan],"SKSA-2027-kad-"+(pilihan+1)+".png"));
muatTurun("simpan",()=>simpanKoleksi(muka,namaPaparan(pek.nama)));
klik("salin",async()=>{
  try{await salinSenarai(pek);maklum("Senarai tugasan disalin.");}
  catch{maklum("Benarkan akses papan klip untuk menyalin.");}
});

function kosongkan(){
  sesi++;proses?.abort();proses=null;
  for(const c of [...muka,belakang]) if(c)c.width=c.height=0;
  kosongkanImej();
  sibuk=false;pek=null;muka=[];belakang=null;giliran=pilihan=0;
  hentiKesan();hentiSinar();pembalut.reset();buangDalamPek();
  for (const d of document.querySelectorAll("dialog[open]"))d.close();
  for(const id of ["nama-koleksi","stat","tapis","album","pemilik","asal-ajk","kad-besar","kad-semasa","kad-bawah","tabur","kedudukan","pengumuman"])$(id).replaceChildren();
  $("butiran").setAttribute("aria-label","Butiran kad");
  $("pintu").reset();digit.value="";resetNama();ralat();petak();sibukSemak(false);
  skrin("masuk","judul");
}
klik("keluar",()=>$("pengesahan").showModal());
klik("sah-keluar",kosongkan);
klik("bunyi",()=>suisBunyi($("bunyi")));
for (const id of ["panduan","tahap"]) klik(id,()=>$("bantuan").showModal());
for (const d of document.querySelectorAll("dialog")) {
  d.querySelector(".tutup").addEventListener("click",()=>d.close());
  d.addEventListener("click",e=>{
    if(e.target!==d)return;
    const r=d.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
  });
  d.addEventListener("close",()=>{if(d.id==="butiran")$("kad-besar").replaceChildren();});
}
document.addEventListener("keydown",e=>{
  if(e.repeat || document.querySelector("dialog[open]") || $("masuk").hidden===false)return;
  if(e.key==="Escape"){e.preventDefault();$("pengesahan").showModal();return;}
  if(e.key==="ArrowRight"||([" ","Enter"].includes(e.key)&&!e.target.closest("button,a,input"))){
    if(!$("sedia").hidden){e.preventDefault();buka();}
    else if(!$("dedah").hidden){e.preventDefault();maju();}
  }
});
addEventListener("pagehide",kosongkan);
for(let i=1;i<mutu.length;i++){
  $("permata").append(permata(i));
  const row=document.createElement("div"),b=document.createElement("b");
  b.style.color=mutu[i].warna; b.textContent="★".repeat(i);
  row.append(permata(i),b);$("senarai-tahap").append(row);
}
hias();petak();
