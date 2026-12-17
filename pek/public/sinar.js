import { gerak, pegun, bunyi, tunggu } from "./kesan.js";

// Puncak satu kilatan lembut untuk setiap bukaan. Tiada kelipan berulang.
export const tempohPutih=[0,0,160,340,690,1500,2300];
let bingkai=0,masa=0;
const lapisan=id=>document.getElementById(id);
const tau=Math.PI*2;

export function hentiSinar(){
  masa++;
  cancelAnimationFrame(bingkai);
  for(const el of [lapisan("kilat"),lapisan("utama"),lapisan("bintang")]){
    for(const a of el.getAnimations())if(!a.animationName)a.cancel();
  }
  for(const id of ["kesan","pancar"]){
    const c=lapisan(id).getContext("2d");
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,c.canvas.width,c.canvas.height);
  }
}

function kanvas(id){
  const el=lapisan(id),d=Math.min(1.6,devicePixelRatio);
  el.width=Math.round(innerWidth*d);el.height=Math.round(innerHeight*d);
  const c=el.getContext("2d");c.scale(d,d);
  return c;
}

function kilatan(node,n){
  const tempoh=tempohPutih[n];
  if(!tempoh||pegun())return Promise.resolve();
  const putih=lapisan("kilat"),r=node.getBoundingClientRect();
  const x=r.left+r.width/2,y=r.top+r.height/2;
  const lebar=Math.hypot(r.width,r.height)*.518;
  const puncak=[0,0,.35,.65,.94,1,1][n];
  const tahan=[0,0,.19,.25,.38,.58,.6][n];
  // Mythic: teras putih dengan lingkaran merah darah yang memenuhi skrin.
  putih.style.background=n===6
    ?"radial-gradient(circle at "+x+"px "+y+"px,#fff 0 "+lebar+"px,#ffd0c4 "+lebar*1.2+"px,#ff2a2ad9 "+lebar*1.75+"px,#8a0010a6 "+lebar*2.6+"px,#2a0006 "+lebar*4+"px)"
    :"radial-gradient(circle at "+x+"px "+y+"px,#fff 0 "+lebar+"px,#ffffffc9 "+lebar*1.24+"px,transparent "+lebar*(n===5?1.85:1.58)+"px)";
  // Gegaran berhenti sewaktu cahaya masih putih, sebelum tugasan muncul.
  if(n>=4){
    const gegar=[0,0,0,0,3,8.5,13][n],bil=[0,0,0,0,7,16,26][n];
    const frames=Array.from({length:bil+1},(_,i)=>{
      const kuat=Math.sin(Math.PI*i/bil)*gegar,arah=i%2?1:-1;
      return {transform:"translate("+arah*kuat+"px,"+kuat*Math.sin(i*9.61)+"px) rotate("+
        kuat*arah*.09+"deg)"};
    });
    const durasi=tempoh*(tahan-.065);
    for(const id of ["utama","bintang"]){
      gerak(lapisan(id),frames,durasi,{easing:"linear",delay:tempoh*.06});
    }
    // Alihkan pusat kilatan bersama pentas agar gegaran kelihatan semasa kad tertutup.
    gerak(putih,frames,durasi,{easing:"linear",delay:tempoh*.06});
  }
  return gerak(putih,[
    {opacity:0},{opacity:puncak,offset:n>=5 ? .09:.15},
    {opacity:puncak,offset:tahan},{opacity:0}
  ],tempoh,{easing:"linear"});
}

function sinarBintang(c,x,y,r,warna){
  c.fillStyle=warna;
  c.beginPath();
  for(let j=0;j<8;j++){
    const saiz=j%2?r*.22:r;
    c.lineTo(x+Math.sin(j*tau/8)*saiz,y+Math.cos(j*tau/8)*saiz);
  }
  c.closePath();c.fill();
}

function tabur(node,t,n){
  if(pegun())return;
  const depan=kanvas("kesan"),lat=kanvas("pancar");
  const r=node.getBoundingClientRect(),px=r.left+r.width/2,py=r.top+r.height/2;
  const jejari=Math.hypot(r.width,r.height)*.49,asas=Math.min(1.22,r.width/335);
  const agung=n>=5,besar=n>=4,mitos=n===6;
  const bil=[0,18,38,78,152,268,420][n];
  const tempoh=[0,1.25,1.6,2.1,2.8,4.15,5.4][n];
  const warna=mitos?["#ffffff","#ff2a2a","#ff7a45","#ffd36b","#b3001b","#ffc2b8"]:
    agung?["#fffef3","#ffb832","#ffe082","#ffefac","#ffffff"]:
    [t.muda,t.warna,"#fffde9",n===4?"#ff96ef":t.tengah,n===4?"#98b5ff":t.muda];
  const pundi=Array.from({length:bil},(_,i)=>{
    const a=Math.random()*tau,v=(.42+Math.random()*.94)*jejari*(besar?2.7:2);
    const lambat=besar&&i%3===1;
    return {a,vx:Math.cos(a)*v,vy:Math.sin(a)*v-jejari*(besar ? .9:.55),
      x:px+Math.cos(a)*r.width*(lambat ? .52:.29),y:py+Math.sin(a)*r.height*(lambat ? .47:.34),
      saiz:asas*(1.8+Math.random()*(besar?6.4:4)),tunda:lambat ? .25+Math.random()*(agung ? .99:.38):Math.random()*.13,
      usia:Math.min(tempoh,(.64+Math.random()*.58)*tempoh*.7),
      warna:warna[i%warna.length],bentuk:i%5,pusing:(Math.random()-.5)*14};
  });
  const sinar=Array.from({length:[0,0,8,16,30,49,72][n]},(_,i)=>({
    sudut:i*2.399964,panjang:jejari*(1.13+Math.random()*(agung?1.66:1.1)),lebar:.008+Math.random()*.038
  }));
  const mula=performance.now(),skala=lat.getTransform().a;
  function pancar(now){
    const u=Math.max(0,(now-mula)*.001),f=u/tempoh;
    // Set semula transform setiap bingkai: konteks GPU yang dipulihkan (PC) kembali ke identiti,
    // lalu clearRect hanya memadam sebahagian kiri atas dan sinaran lama tertinggal.
    for(const c of [lat,depan]){
      c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,c.canvas.width,c.canvas.height);
      c.setTransform(skala,0,0,skala,0,0);
    }
    if(u>tempoh)return;
    if(n>1){
      lat.save();lat.translate(px,py);lat.globalCompositeOperation="lighter";
      const kembang=1-Math.exp(-u*8);
      lat.rotate((agung ? .24:.17)*u);
      lat.scale(.35+.7*kembang,.35+.7*kembang);
      const g=lat.createRadialGradient(0,0,0,0,0,jejari*2.4);
      g.addColorStop(0,t.muda);g.addColorStop(.35,t.warna+"dd");g.addColorStop(1,t.tengah+"00");
      lat.fillStyle=g;lat.globalAlpha=(1-f)*(besar ? .7:.36);
      lat.fillRect(-jejari*2.5,-jejari*2.5,jejari*5,jejari*5);
      lat.globalAlpha=Math.max(0,1-f*1.3)*(besar ? .88:.45);
      for(const a of sinar){
        const b=a.sudut,d=a.panjang;
        const x=d*Math.cos(b),y=d*Math.sin(b);
        if(!a.isi){
          const kilau=lat.createLinearGradient(0,0,x,y);
          kilau.addColorStop(0,t.muda);kilau.addColorStop(.37,t.warna+"c8");
          kilau.addColorStop(.74,t.warna+"59");kilau.addColorStop(1,t.tengah+"00");
          a.isi=kilau;
        }
        lat.fillStyle=a.isi;
        lat.beginPath();lat.moveTo(0,0);
        lat.lineTo(d*Math.cos(b-a.lebar),d*Math.sin(b-a.lebar));
        lat.lineTo(d*Math.cos(b+a.lebar),d*Math.sin(b+a.lebar));
        lat.closePath();lat.fill();
      }
      for(let i=0;i<n-1;i++){
        const onde=(u-i*(mitos?.22:.145))/(agung?(mitos?1.7:1.35):.92);
        if(onde<0||onde>=1)continue;
        lat.globalAlpha=(1-onde)**1.3;
        lat.strokeStyle=i%2?t.muda:t.warna;lat.lineWidth=1.2+(1-onde)*3;
        lat.beginPath();lat.arc(0,0,jejari*(.48+1.85*(1-(1-onde)**2)),0,tau);lat.stroke();
      }
      lat.restore();
    }
    for(const p of pundi){
      const t=u-p.tunda;
      if(t<0||t>p.usia)continue;
      const d=(1-Math.exp(-2.28*t))/2.28;
      const x=p.x+p.vx*d+Math.sin(p.a+3.7*t)*15,y=p.y+p.vy*d+132*t*t;
      if(x<-20||y<-20||x>innerWidth+20||y>innerHeight+20)continue;
      const dalam=x>r.left+7&&x<r.right-7&&y>r.top+12&&y<r.bottom-12;
      const c=dalam&&t>.18?lat:depan;
      c.save();c.globalAlpha=Math.max(0,Math.min(1,(p.usia-t)*2.3,(1-f)*4));
      c.translate(x,y);c.rotate(t*p.pusing+p.a);c.fillStyle=p.warna;
      const z=p.saiz;
      if(p.bentuk<2){
        if(besar){c.shadowBlur=9;c.shadowColor=p.warna;}
        sinarBintang(c,0,0,z*(.9+.38*Math.sin(6.5*t+p.a)),p.warna);
      }else if(p.bentuk===2){
        c.fillRect(-z*.45,-z,z*.9,z*1.95*Math.cos(t*9));
      }else{
        c.beginPath();c.arc(0,0,z*.39,0,tau);c.fill();
      }
      c.restore();
    }
    bingkai=requestAnimationFrame(pancar);
  }
  bingkai=requestAnimationFrame(pancar);
}

// Mulakan sinaran dan bunyi pada detik kilatan mula pudar.
export async function sinaran(node,t,n,dedah){
  hentiSinar();
  const id=masa;
  if(n===6)bunyi("kad",6);
  const cahaya=kilatan(node,n);
  await tunggu(tempohPutih[n]*[0,0,.15,.24,.38,.58,.6][n]);
  if(id!==masa)return;
  dedah();
  if(n<6)bunyi("kad",n);
  tabur(node,t,n);
  await cahaya;
}
