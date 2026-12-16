// Semua koordinat potongan diukur pada pek, termasuk apabila pek dicondongkan.
import { gerak, pegun, bunyi, sediaBunyi } from "./kesan.js";

const jarak=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const antara=(a,b,u)=>({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u});
const had=(n,a,b)=>Math.max(a,Math.min(n,b));
const panjang=garis=>garis.slice(1).reduce((s,p,i)=>s+jarak(p,garis[i]),0);

function ukuran(node){
  const kotak=node.getBoundingClientRect(),w=node.offsetWidth,h=node.offsetHeight;
  const cx=kotak.left+kotak.width/2,cy=kotak.top+kotak.height/2;
  const m=new DOMMatrix(getComputedStyle(node).transform), songsang=m.inverse();
  function ubah(p,mat,a,b,u,v){
    const q=new DOMPoint(p.x-a,p.y-b).matrixTransform(mat);
    return {x:q.x+u,y:q.y+v};
  }
  return {w,h,kePek:p=>ubah(p,songsang,cx,cy,w/2,h/2),keSkrin:p=>ubah(p,m,w/2,h/2,cx,cy)};
}

// Kerat ruas pada segi empat menggunakan sela parameter, termasuk ruas menegak.
function ruas(a,b,w,h){
  let kiri=0,kanan=1;
  for(const [s,d,n] of [[a.x,b.x-a.x,w],[a.y,b.y-a.y,h]]){
    if(Math.abs(d)<.0001){
      if(s<0||s>n)return null;
    }else{
      const x=-s/d,y=(n-s)/d;
      kiri=Math.max(kiri,Math.min(x,y));
      kanan=Math.min(kanan,Math.max(x,y));
    }
  }
  return kanan>kiri?[antara(a,b,kiri),antara(a,b,kanan)]:null;
}

function dalamPek(garis,w,h){
  const kumpulan=[];
  let semasa=[];
  for(let i=1;i<garis.length;i++){
    const r=ruas(garis[i-1],garis[i],w,h);
    if(!r)continue;
    if(!semasa.length||jarak(semasa.at(-1),r[0])>.05){
      semasa=[r[0]];
      kumpulan.push(semasa);
    }
    if(jarak(semasa.at(-1),r[1])>.01)semasa.push(r[1]);
  }
  return kumpulan.sort((a,b)=>panjang(b)-panjang(a))[0]||[];
}

function sambungTepi(garis,w,h){
  function hujung(a){
    const p=a[0],q=a.find(t=>jarak(p,t)>12)||a.at(-1);
    return antara(p,q,-3*(w+h)/Math.max(1,jarak(p,q)));
  }
  const jauh=[hujung(garis),...garis,hujung([...garis].reverse())];
  return dalamPek(jauh,w,h);
}

function gerigi(laluan,w,h){
  const titik=[laluan[0]];
  let sisa=0;
  for(let i=1;i<laluan.length;i++){
    const a=laluan[i-1],b=laluan[i],d=jarak(a,b);
    if(d<.01)continue;
    let j=3.2-sisa;
    for(;j<d;j+=3.2){
      const p=antara(a,b,j/d);
      const k=(Math.random()-.5)*3.5+(titik.length%2?1:-1)*.65;
      titik.push({x:had(p.x-(b.y-a.y)/d*k,0,w),y:had(p.y+(b.x-a.x)/d*k,0,h)});
    }
    sisa=d-j+3.2;
  }
  titik.push(laluan.at(-1));
  return titik;
}

function keliling(p,w,h){
  if(Math.abs(p.y)<.01)return p.x;
  if(Math.abs(p.x-w)<.01)return w+p.y;
  if(Math.abs(p.y-h)<.01)return 2*w+h-p.x;
  return 2*(w+h)-p.y;
}

function bucu(a,b,w,h){
  const dari=keliling(a,w,h),ke=keliling(b,w,h),pusing=2*(w+h);
  const akhir=ke<=dari?ke+pusing:ke;
  const semua=[[0,0,0],[w,w,0],[w+h,w,h],[2*w+h,0,h]];
  const sudut=[];
  for(const k of [0,pusing]){
    for(const [l,x,y] of semua)if(l+k>dari+.001&&l+k<akhir-.001)sudut.push({x,y});
  }
  return sudut;
}

// Pek hanya terkoyak jika leretan merentasi pek dari satu tepi ke tepi yang lain.
// Leretan separuh jalan atau potongan kecil di bucu hanya meninggalkan kesan cahaya.
export function merentas(jejak,w,h){
  const g=dalamPek(jejak,w,h);
  if(g.length<2)return false;
  const m=Math.min(w,h)*.07;
  const tepi=p=>p.x<=m?"kiri":p.x>=w-m?"kanan":p.y<=m?"atas":p.y>=h-m?"bawah":null;
  const a=tepi(g[0]),b=tepi(g.at(-1));
  return Boolean(a&&b&&a!==b);
}

const luas=g=>Math.abs(g.reduce((t,p,i)=>{const q=g[(i+1)%g.length];return t+p.x*q.y-q.x*p.y;},0))/2;
function dalamPoligon(p,g){
  let masuk=false;
  for(let i=0,j=g.length-1;i<g.length;j=i++){
    const a=g[i],b=g[j];
    if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)masuk=!masuk;
  }
  return masuk;
}
// Kad (80% lebar pek) hanya boleh keluar jika satu sisi pek terbuka sekurang-kurangnya selebar kad.
export function bolehKeluar(dibuang,w,h){
  const buka=p=>dibuang.some(g=>dalamPoligon(p,g));
  const k=w*.8/2/h;
  return [
    [{x:w*.1,y:h*.02},{x:w*.9,y:h*.02}],[{x:w*.1,y:h*.98},{x:w*.9,y:h*.98}],
    [{x:w*.02,y:h*(.5-k)},{x:w*.02,y:h*(.5+k)}],[{x:w*.98,y:h*(.5-k)},{x:w*.98,y:h*(.5+k)}]
  ].some(([a,b])=>buka(a)&&buka(b)&&buka({x:(a.x+b.x)/2,y:(a.y+b.y)/2}));
}

// Buat dua poligon pelengkap. Kedua-dua belah berkongsi gerigi yang sama.
export function keratan(jejak,w,h){
  let garis=dalamPek(jejak,w,h);
  if(garis.length<2||panjang(garis)<16){
    // Leret di luar pek masih mengoyak mengikut arah serta bentuk gerak tangan.
    const x=jejak.map(p=>p.x),y=jejak.map(p=>p.y);
    const cx=(Math.min(...x)+Math.max(...x))/2,cy=(Math.min(...y)+Math.max(...y))/2;
    garis=dalamPek(jejak.map(p=>({x:p.x-cx+w/2,y:p.y-cy+h/2})),w,h);
  }
  let rentas=garis.length>1?sambungTepi(garis,w,h):[];
  if(rentas.length<2||jarak(rentas[0],rentas.at(-1))<Math.min(w,h)*.13){
    const a=jejak[0],b=jejak.reduce((m,p)=>jarak(a,p)>jarak(a,m)?p:m,a);
    const dx=b.x-a.x,dy=b.y-a.y;
    const v=Math.hypot(dx,dy)>1?{x:dx,y:dy}:{x:w,y:h*.13};
    rentas=sambungTepi([{x:w/2-v.x,y:h/2-v.y},{x:w/2+v.x,y:h/2+v.y}],w,h);
  }
  const retak=gerigi(rentas,w,h);
  const awal=retak[0],akhir=retak.at(-1),d=jarak(awal,akhir);
  const normal={x:(awal.y-akhir.y)/d,y:(akhir.x-awal.x)/d};
  const satu=[...retak,...bucu(akhir,awal,w,h)];
  const dua=[...retak.slice().reverse(),...bucu(awal,akhir,w,h)];
  return {retak,satu,dua,normal};
}

// Jejak jari dilukis dalam koordinat skrin. Bahagian yang dilalui kekal menyala
// di atas pek, sementara hujung cahaya dan percikan mengikuti penuding.
function jejakCahaya(canvas){
  let ctx,rasuk=0,leretan=[],habuk=[],mulaPudar=0,auto=0,ukuranPek;
  function henti(){
    cancelAnimationFrame(rasuk);rasuk=0;
    leretan=[];habuk=[];mulaPudar=auto=0;
    if(ctx)ctx.clearRect(0,0,innerWidth,innerHeight);
  }
  function mula(geo){
    henti();ukuranPek=geo;
    const d=Math.min(devicePixelRatio,2);
    canvas.width=Math.round(innerWidth*d);canvas.height=Math.round(innerHeight*d);
    ctx=canvas.getContext("2d");ctx.scale(d,d);
    ctx.lineJoin=ctx.lineCap="round";
  }
  function percik(p,masa,bil){
    if(pegun())return;
    for(let j=0;j<bil;j++){
      const sudut=Math.random()*Math.PI*2, laju=35+Math.random()*210;
      habuk.push({p,masa,dx:Math.cos(sudut)*laju,dy:Math.sin(sudut)*laju-60,
        saiz:.6+Math.random()*2.1,hayat:250+Math.random()*380});
    }
    if(habuk.length>170)habuk.splice(0,habuk.length-170);
  }
  function tambah(p){
    const hujung=leretan.at(-1),masa=performance.now();
    const d=hujung?jarak(hujung,p):1;
    if(d<.8)return;
    if(hujung)percik(p,masa,Math.min(8,Math.ceil(d*.28)));
    leretan.push({...p,masa});
    if(!rasuk)rasuk=requestAnimationFrame(lukis);
  }
  function garisan(g,warna,tebal){
    if(g.length<2)return;
    ctx.strokeStyle=warna;ctx.lineWidth=tebal;ctx.beginPath();ctx.moveTo(g[0].x,g[0].y);
    for(let i=1;i<g.length;i++)ctx.lineTo(g[i].x,g[i].y);
    ctx.stroke();
  }
  function lukis(now){
    rasuk=0;
    ctx.clearRect(0,0,innerWidth,innerHeight);
    const pudar=mulaPudar?Math.max(0,1-(now-mulaPudar)/265):1;
    const garis=auto?leretan.slice(0,Math.ceil(leretan.length*had((now-auto)/220,.02,1))):leretan;
    if(!garis.length)return;
    if(pudar>0){
      ctx.save();
      ctx.globalAlpha=pudar;
      if(garis.length>1){
        const {w,h,keSkrin}=ukuranPek;
        ctx.save();ctx.beginPath();
        [[0,0],[w,0],[w,h],[0,h]].map(([x,y])=>keSkrin({x,y})).forEach(p=>ctx.lineTo(p.x,p.y));
        ctx.closePath();ctx.clip();
        garisan(garis,"#36214cb8",5.4);
        garisan(garis,"#ffdb8f",2.8);
        garisan(garis,"#fffdee",1.1);
        ctx.restore();
      }
      const hujung=garis.at(-1);
      const ekor=auto?garis.slice(-23):garis.filter(p=>now-p.masa<240);
      if(!pegun()){
        ctx.globalCompositeOperation="lighter";
        garisan(ekor,"#eb741f26",22);
        garisan(ekor,"#ff9e3259",10);
        garisan(ekor,"#ffda84",4);
        garisan(ekor,"white",1.8);
        const g=ctx.createRadialGradient(hujung.x,hujung.y,0,hujung.x,hujung.y,38);
        g.addColorStop(0,"#ffffff");g.addColorStop(.1,"#ffe6ad");g.addColorStop(.36,"#ffaf4870");g.addColorStop(1,"#ff780000");
        ctx.fillStyle=g;ctx.fillRect(hujung.x-38,hujung.y-38,76,76);
        if(auto)percik(hujung,now,3);
      }
      ctx.restore();
    }
    habuk=habuk.filter(h=>now-h.masa<h.hayat);
    for(const h of habuk){
      const d=Math.max(0,now-h.masa),t=d*.001;
      const x=h.p.x+h.dx*t,y=h.p.y+h.dy*t+210*t*t;
      ctx.globalAlpha=1-d/h.hayat;
      garisan([{x,y},{x:x-h.dx*.026,y:y-h.dy*.026}],"#fff2bd",h.saiz);
    }
    ctx.globalAlpha=1;
    if(pudar>0||habuk.length)rasuk=requestAnimationFrame(lukis);
    else henti();
  }
  function demo(laluan){
    auto=performance.now();
    leretan=laluan;
    rasuk=requestAnimationFrame(lukis);
  }
  function tamat(laluan){
    mulaPudar=performance.now();auto=0;
    leretan=laluan.map(p=>({...p,masa:mulaPudar}));
    for(let i=0;i<laluan.length;i+=3)percik(laluan[i],mulaPudar,3);
    if(!rasuk)rasuk=requestAnimationFrame(lukis);
  }
  return {mula,tambah,tamat,demo,henti};
}

function kerajang(el,titik,w,h){
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
  svg.setAttribute("viewBox","0 0 "+w+" "+h);
  svg.setAttribute("class","koyakan");
  svg.setAttribute("aria-hidden","true");
  for(const [tebal,warna] of [[8,"#1f103b"],[6,"#d38c26"],[3,"#ffefbf"],[1.6,"#ffffff"]]){
    const t=document.createElementNS(ns,"polyline");
    t.setAttribute("points",titik.map(p=>p.x+","+p.y).join(" "));
    t.setAttribute("fill","none");t.setAttribute("stroke",warna);
    t.setAttribute("stroke-width",tebal);t.setAttribute("stroke-linejoin","round");
    svg.append(t);
  }
  el.append(svg);
}

export function sediakanKoyak(node,aktif,buka){
  const sinar=document.querySelector("#pentas-pek .sinar");
  // Pek dipaparkan oleh satu lapisan; setiap potongan membalutnya dengan clip-path baharu
  // (bersarang), jadi beberapa potongan kecil boleh berkumpul pada pek yang sama.
  const [asas,lebihan]=node.querySelectorAll(".cebisan");
  lebihan.hidden=true;
  let lapis=asas,dibuang=[];
  const cahaya=jejakCahaya(document.querySelector("#jejak"));
  let jari=null,versi=0;
  function reset(){
    versi++;cahaya.henti();jari=null;
    node.querySelectorAll(".potongan").forEach(e=>e.remove());
    node.append(asas);lapis=asas;dibuang=[];
    for(const el of [asas,sinar]){
      el.getAnimations().filter(a=>!a.animationName).forEach(a=>a.cancel());
      el.removeAttribute("style");
      el.replaceChildren();
    }
  }
  function mula(e){
    if(!aktif()||jari||e.button!==0||!e.isPrimary||e.target.closest("header a,header button,dialog"))return;
    const geo=ukuran(node);
    jari={id:e.pointerId,geo,laluan:[{x:e.clientX,y:e.clientY}],seret:false};
    sediaBunyi();
    cahaya.mula(geo);
    const tempat=e.target.closest("button")||document.querySelector("#sedia");
    tempat.setPointerCapture(e.pointerId);
  }
  function gerakkan(e){
    if(!jari||jari.id!==e.pointerId)return;
    const {laluan}=jari;
    const p={x:e.clientX,y:e.clientY};
    if(jarak(p,laluan.at(-1))<1)return;
    if(!jari.seret&&jarak(p,laluan[0])>5){
      jari.seret=true;
      cahaya.tambah(laluan[0]);
    }
    if(jari.seret){
      laluan.push(p);cahaya.tambah(p);
      if(laluan.length>1500)jari.laluan=laluan.filter((_,i)=>i%2===0);
    }
  }
  function lepas(e){
    if(!jari||jari.id!==e.pointerId)return;
    gerakkan(e);
    const {laluan,geo}=jari;
    jari=null;
    if(!aktif()||panjang(laluan)<17){cahaya.henti();return;}
    const dalam=laluan.map(geo.kePek);
    // Leretan yang tidak sampai ke tepi lain hanya meninggalkan kesan garisan.
    if(!merentas(dalam,geo.w,geo.h)){cahaya.tamat(laluan);return;}
    const potong=keratan(dalam,geo.w,geo.h);
    if(bolehKeluar([...dibuang,kecil(potong)],geo.w,geo.h))buka({geo,laluan,potong});
    else potongKecil(geo,potong);
  }
  document.addEventListener("pointerdown",mula);
  document.addEventListener("pointermove",e=>{
    if(!jari)return;
    for(const p of e.getCoalescedEvents?.()||[])gerakkan(p);
    gerakkan(e);
  });
  document.addEventListener("pointerup",lepas);
  document.addEventListener("pointercancel",e=>{
    if(jari?.id===e.pointerId){jari=null;cahaya.henti();}
  });
  addEventListener("blur",()=>{if(jari){jari=null;cahaya.henti();}});

  const kecil=k=>luas(k.satu)<luas(k.dua)?k.satu:k.dua;
  const klip=(g,w,h)=>"polygon(evenodd,"+g.map(t=>t.x/w*100+"% "+t.y/h*100+"%").join(",")+")";
  // Belah lapisan semasa kepada dua: [cebisan yang kekal, cebisan yang tercabut].
  function belah({retak,satu,dua},w,h){
    const besar=kecil({satu,dua})===satu?dua:satu,kecilnya=besar===satu?dua:satu;
    const [kekal,cabut]=[besar,kecilnya].map((g,i)=>{
      const el=document.createElement("span");
      el.className="potongan";el.style.clipPath=klip(g,w,h);
      el.append(i?lapis.cloneNode(true):lapis);
      kerajang(el,retak,w,h);
      return el;
    });
    node.append(kekal,cabut);
    lapis=kekal;dibuang.push(kecilnya);
    return [kekal,cabut,kecilnya===dua?-1:1];
  }
  function terbang(el,normal,s,w,h){
    const dx=normal.x*s,dy=normal.y*s,putar=s*(12+Math.abs(dx)*9);
    return gerak(el,[
      {transform:"translate3d(0,0,0)"},
      {transform:"translate3d("+dx*11+"px,"+dy*11+"px,2px) rotate("+putar*.15+"deg)",offset:.19},
      {transform:"translate3d("+dx*w*.4+"px,"+dy*h*.32+"px,12px) rotate("+putar*.42+"deg) rotateX("+dy*24+"deg) rotateY("+dx*24+"deg)",opacity:.97,offset:.52},
      {transform:"translate3d("+dx*w*1.55+"px,"+(dy*h*1.04+h*.25)+"px,42px) rotate("+putar+"deg) rotateX("+dy*51+"deg) rotateY("+dx*51+"deg)",opacity:0}
    ],715,{easing:"cubic-bezier(.34,.02,.53,1)",fill:"forwards"});
  }
  function kilat(retak,w,h){
    const p=retak[Math.floor(retak.length/2)];
    sinar.style.left=(50+(p.x-w/2)/sinar.parentElement.offsetWidth*100)+"%";
    sinar.style.top=(p.y/h*100)+"%";
    return gerak(sinar,[
      {opacity:0,transform:"translate(-50%,-50%) scale(.015)"},
      {opacity:1,transform:"translate(-50%,-50%) scale(1.6)",offset:.49},
      {opacity:0,transform:"translate(-50%,-50%) scale(2.9)"}
    ],720);
  }
  // Potongan kecil: hanya cebisan itu tercabut; pek kekal tertutup.
  // shortcut: potongan yang hanya melalui kawasan yang sudah tercabut masih dikira, cukup untuk leretan biasa.
  async function potongKecil(geo,potong){
    const {w,h,keSkrin}=geo,id=versi;
    bunyi("koyak");cahaya.tamat(potong.retak.map(keSkrin));
    const [,cabut,s]=belah(potong,w,h);
    await Promise.all([terbang(cabut,potong.normal,s,w,h),kilat(potong.retak,w,h)]);
    cabut.remove();
    if(id===versi)cahaya.henti();
  }

  async function koyakkan(gerakan){
    const id=versi, geo=gerakan?.geo||ukuran(node);
    const {w,h,keSkrin}=geo;
    if(pegun()){cahaya.henti();bunyi("koyak");return null;}
    const potong=gerakan?.potong||keratan(
      [{x:0,y:h*.16},{x:w*.36,y:h*.23},{x:w*.72,y:h*.21},{x:w,y:h*.3}],w,h);
    const paparan=potong.retak.map(keSkrin);
    if(!gerakan){
      cahaya.mula(geo);cahaya.demo(paparan);
      await new Promise(siap=>setTimeout(siap,215));
      if(id!==versi)return null;
    }
    bunyi("koyak");cahaya.tamat(paparan);
    // Cebisan yang kekal ialah badan pek; ia dicabut kemudian oleh app selepas koyakan.
    const [badan,cabut,s]=belah(potong,w,h);
    const dx=potong.normal.x*-s,dy=potong.normal.y*-s;
    await Promise.all([
      terbang(cabut,potong.normal,s,w,h),kilat(potong.retak,w,h),
      gerak(badan,[{transform:"translate3d(0,0,0)"},
        {transform:"translate3d("+dx*7+"px,"+dy*7+"px,0) rotate("+dx*-1.5+"deg)"}],420,{fill:"forwards"})
    ]);
    if(id===versi)cahaya.henti();
    return badan;
  }
  return {reset,koyakkan};
}
