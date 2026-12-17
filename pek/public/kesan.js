// Kesan gerakan, cahaya dan bunyi tempatan. Tiada permintaan media luar.
const kurangkan = matchMedia("(prefers-reduced-motion: reduce)");
export const pegun = () => kurangkan.matches;
export const tunggu = ms => new Promise(siap => setTimeout(siap, pegun() ? 0 : ms));

export function gerak(el, frames, ms, pilihan = {}) {
  if (pegun() || !el.animate) return Promise.resolve();
  const a = el.animate(frames, {duration:ms,easing:"cubic-bezier(.2,.7,.22,1)",...pilihan});
  return a.finished.catch(()=>{});
}

function rawak(benih) {
  let x=benih;
  return () => {x = (x*16807)%2147483647;return x/2147483647;};
}

function saiz(canvas) {
  const d = Math.min(devicePixelRatio,2);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = Math.round(w*d); canvas.height = Math.round(h*d);
  const c=canvas.getContext("2d"); c.scale(d,d);
  return {c,w,h};
}

function angkasa() {
  const {c,w,h}=saiz(document.querySelector("#bintang"));
  const r=rawak(272);
  for(let i=0;i<Math.min(650, w*h/2090);i++) {
    const x=r()*w, y=r()*h, b=r();
    // Tinggalkan ruang tenang di belakang teks, medan dan legenda.
    if ((y>h-127 && Math.abs(x-w/2)<355) ||
       (w>780 && y>h*.2 && y<h*.78 && Math.abs(x-(w/2+Math.min(w*.23,280)))<210) ||
       (w<=780 && y>h*.44 && Math.abs(x-w/2)<190)) continue;
    c.fillStyle=i%5===2?"#ffcf80":"#d4dcff";
    c.globalAlpha=.25+r()*.7;
    c.beginPath();c.arc(x,y,.27+b*b*.96,0,Math.PI*2);c.fill();
    if (i%25===1) {
      const d=3+r()*5;
      c.save();c.translate(x,y);
      c.shadowBlur=9;c.shadowColor=c.fillStyle;
      c.beginPath();c.moveTo(0,-d);c.quadraticCurveTo(.5,-.35,d*.8,0);
      c.quadraticCurveTo(.4,.5,0,d);c.quadraticCurveTo(-.4,.3,-d*.8,0);
      c.quadraticCurveTo(-.4,-.4,0,-d);c.fill();c.restore();
    }
  }
}

function gelang(i) {
  const id="orbit-"+i;
  let tanda="";
  for(let j=0;j<144;j++){
    const utama=j%18===0;
    tanda+=`<g transform="rotate(${j*2.5})"><path d="M0 -262V-${utama?243:j%6?258:252}" stroke-opacity="${j%6 ? .35 : .84}"/>${utama?'<path d="M0 -286 5 -267 0 -248 -5 -267Z" fill="#ffd483"/><path d="m0 -279 3 12-3 11-3-11Z" fill="#7c532e"/>':''}</g>`;
  }
  return `<svg viewBox="-300 -300 600 600" aria-hidden="true">
  <defs><linearGradient id="${id}" x1="0" y1="0" x2="100%" y2="90%">
  <stop stop-color="#ffcb76"/><stop offset=".25" stop-color="#fcc784" stop-opacity=".16"/>
  <stop offset=".53" stop-color="#ffdb9e"/><stop offset=".77" stop-color="#ffb770" stop-opacity=".15"/>
  <stop offset="1" stop-color="#fcdd91"/></linearGradient></defs>
  <g fill="none" stroke="url(#${id})">
  <circle r="285" stroke-width=".9" opacity=".48"/><circle r="268" stroke-width="1.6" opacity=".85"/>
  <circle r="245" stroke-width=".8" stroke-dasharray="2 5" opacity=".55"/>
  <ellipse rx="326" ry="151" transform="rotate(-37)" stroke-width="1.4" opacity=".74"/>
  <ellipse rx="320" ry="147" transform="rotate(-38)" stroke-width=".65" opacity=".4"/>
  <circle r="221" stroke-width=".8" opacity=".58"/></g>
  <g stroke="#ffdb94" stroke-width="1.1" opacity=".65">${tanda}</g>
  </svg>`;
}

export function hias() {
  angkasa();
  let id;
  addEventListener("resize",()=>{cancelAnimationFrame(id);id=requestAnimationFrame(angkasa);});
  document.querySelectorAll(".orbit").forEach((node,i)=>node.innerHTML=gelang(i));
  document.querySelectorAll(".percikan").forEach(node=>{
    const r=rawak(2027);
    for(let n=0;n<22;n++) {
      const el=document.createElement("i");
      const sisi=n%2===0, y=r();
      const x=(sisi ? 1 : 0)+(sisi?-1:1)*(.02+r()*.16);
      const panjang=n%3===0?11+r()*15:4+r()*7;
      el.style.cssText=`left:${x*100}%;top:${y*100}%;width:${panjang*.84}px;height:${panjang}px;animation-delay:${-r()*5}s;color:${n%3===1?"#ddd2ff":"#ffdd8f"}`;
      node.append(el);
    }
  });
}

let riak=0;
export function hentiKesan() {
  cancelAnimationFrame(riak);
  const el = document.querySelector("#kesan");
  const c=el.getContext("2d");
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,el.width,el.height);
}
export function letup(node, warna, bil=70, dariAtas=false) {
  hentiKesan();
  if(pegun()) return;
  const {c,w,h}=saiz(document.querySelector("#kesan"));
  const box=node.getBoundingClientRect();
  const pusat={x:box.left+box.width/2,y:box.top+box.height*(dariAtas ? .15 : .48)};
  const skala=Math.min(w/480,1.25), banyak=bil>100;
  const serpihan=Array.from({length:bil},(_,i)=>{
    const sudut=Math.random()*Math.PI*2;
    const v=(.46+Math.random()*.62)*Math.min(570,h*.66)*skala;
    return {vx:Math.cos(sudut)*v,vy:Math.sin(sudut)*v-(banyak ? 180:95), saiz:2+Math.random()*6,
      awal:Math.random()*.15, masa:.7+Math.random()*(banyak?1.25:.72), arah:Math.random()*10-5,
      warna:[warna,"#fff4cb",warna,"#ffcb55","#ffffff"][i%5]};
  });
  let mula=performance.now();const sk=c.getTransform().a;
  function bingkai(now) {
    const t=(now-mula)/1000;
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,c.canvas.width,c.canvas.height);c.setTransform(sk,0,0,sk,0,0);
    for(const [i,p] of serpihan.entries()) {
      const a=t-p.awal;
      if(a<0||a>p.masa) continue;
      const d=(1-Math.exp(-2.25*a))/2.25;
      const x=pusat.x+p.vx*d*2.3, y=pusat.y+p.vy*d*1.7+230*a*a;
      c.save();c.translate(x,y);c.rotate(a*p.arah);c.fillStyle=p.warna;
      c.globalAlpha=Math.min(1,(p.masa-a)*2.5);
      const r=p.saiz*skala;
      if(i%3) c.fillRect(-r*.55,-r*.42,r*1.2,r*Math.cos(a*7));
      else {
        c.shadowColor=warna;c.shadowBlur=9;c.beginPath();
        for(let j=0;j<8;j++) {const s=j%2?r*.26:r;c.lineTo(Math.sin(j*Math.PI/4)*s,Math.cos(j*Math.PI/4)*s);}
        c.fill();
      }
      c.restore();
    }
    if(t<2.3) riak=requestAnimationFrame(bingkai);
  }
  riak=requestAnimationFrame(bingkai);
}

let audio, hidup=true, sfx;
export function sediaBunyi(){
  try{
    if(!hidup) return;
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if(audio.state==="suspended") audio.resume().catch(()=>{});
    // SFX dedahan setiap tahap dijana dalam Google Flow (Veo), dimuat sekali sahaja.
    sfx ||= ["","tahap-1","tahap-2","tahap-3","tahap-4","tahap-5","mythic"].map(n=>n&&
      fetch("bunyi/"+n+".mp3").then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>audio.decodeAudioData(b)).catch(()=>null));
  } catch { /* Semua interaksi boleh digunakan tanpa audio. */ }
}
export function suisBunyi(btn) {
  hidup=!hidup;
  btn.setAttribute("aria-pressed",String(hidup));
  btn.title=hidup?"Matikan bunyi":"Hidupkan bunyi";
  btn.querySelector("use").setAttribute("href","#i-"+(hidup?"bunyi":"senyap"));
  if(!hidup) audio?.suspend().catch(()=>{});
  else {sediaBunyi();bunyi("sedia");}
}
export function bunyi(aksi,tahap=1) {
  if(!hidup||!audio) return;
  if(aksi==="kad" && sfx?.[tahap]) {
    // Fail belum ada: kembali kepada nada sintetik.
    sfx[tahap].then(buf=>{
      if(!buf) return bunyiNota(aksi,tahap);
      if(!hidup) return;
      const src=audio.createBufferSource(),g=audio.createGain();
      src.buffer=buf;g.gain.value=.9;src.connect(g).connect(audio.destination);src.start();
    });
    return;
  }
  bunyiNota(aksi,tahap);
}
function bunyiNota(aksi,tahap){
  if(!hidup||!audio) return;
  const t=audio.currentTime;
  if(aksi==="koyak" || aksi==="selak") {
    const masa=aksi==="koyak" ? .33 : .17, sampel=audio.sampleRate;
    const buf=audio.createBuffer(1,Math.floor(masa*sampel),sampel), x=buf.getChannelData(0);
    for(let i=0;i<x.length;i++) x[i]=(Math.random()*2-1)*Math.sin(i/x.length*Math.PI)*(.5+Math.random()*.5);
    const src=audio.createBufferSource(), tapis=audio.createBiquadFilter(), g=audio.createGain();
    src.buffer=buf;tapis.type="bandpass";
    tapis.frequency.setValueAtTime(aksi==="koyak"?3900:2200,t);
    tapis.frequency.exponentialRampToValueAtTime(430,t+masa);
    g.gain.value=aksi==="koyak" ? .23 : .11;
    src.connect(tapis).connect(g).connect(audio.destination);src.start();
    return;
  }
  const nota=aksi==="sedia"?[523,784]:aksi==="koleksi"?[523,659,784,1046,1318]:
    [[523],[494,740],[523,784],[523,659,988],[659,831,988,1318],[392,523,659,784,1046,1318,1568],
     [196,262,311,392,523,622,784,1046,1245,1568]][tahap];
  nota.forEach((hz,i)=>{
    const os=audio.createOscillator(),g=audio.createGain(),mula=t+i*.077;
    os.type="sine";os.frequency.value=hz;
    g.gain.setValueAtTime(.0001,mula);g.gain.exponentialRampToValueAtTime(.075,mula+.019);
    g.gain.exponentialRampToValueAtTime(.0001,mula+.66);
    os.connect(g).connect(audio.destination);os.start(mula);os.stop(mula+.7);
  });
}

export function condong(sasaran,elemen){
  const kosong=()=>{
    const el=elemen();if(!el)return;
    ["--rx","--ry","--suluh"].forEach(k=>el.style.removeProperty(k));
  };
  sasaran.addEventListener("pointermove",e=>{
    if(pegun()||e.pointerType!=="mouse") return;
    const el=elemen();if(!el)return;
    const r=sasaran.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    el.style.setProperty("--rx",(0.5-y)*11+"deg");
    el.style.setProperty("--ry",(x-0.5)*13+"deg");
    el.style.setProperty("--suluh",(1-x)*125-12+"%");
  });
  sasaran.addEventListener("pointerleave",kosong);
}
