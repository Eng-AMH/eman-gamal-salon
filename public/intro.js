/* intro.js — «باب القوس»: قوس دهبي منقوش بيترسم حوالين اللوجو، يتحول لشباك على الصالون،
   وبعدين يكبر لحد ما نعدي منه للصفحة. ضغطة = تسريع. */
(()=>{
const MIN_SHOW=1700,MAX_WAIT=4200;
const H=document.documentElement,q=new URLSearchParams(location.search);
const nav=(performance.getEntriesByType&&performance.getEntriesByType('navigation')[0])||{};
let same=false;try{same=new URL(document.referrer).origin===location.origin}catch(e){}
const skip=q.has('nointro')||location.hash.length>1||nav.type==='back_forward'||(nav.type==='navigate'&&same)
  ||matchMedia('(prefers-reduced-motion:reduce)').matches||!/^\/(index\.html)?$/.test(location.pathname);
if(skip&&!q.has('intro'))return;
H.classList.add('intro');
const KEYS=[' ','PageDown','PageUp','ArrowDown','ArrowUp','End','Home'];
const lock=e=>{if(e.type==='keydown'&&!KEYS.includes(e.key))return;e.preventDefault()};
const EV=['wheel','touchmove','keydown'];EV.forEach(n=>addEventListener(n,lock,{passive:false}));
let over=false;
const done=()=>{over=true;EV.forEach(n=>removeEventListener(n,lock));H.classList.remove('intro');const el=document.getElementById('intro');if(el)el.remove()};
const clamp=v=>Math.max(0,Math.min(1,v));
const io=v=>v<.5?8*v**4:1-(-2*v+2)**4/2;
const mix=(a,b,t)=>a+(b-a)*t;

addEventListener('DOMContentLoaded',()=>{
  const root=document.getElementById('intro'),cv=root&&root.querySelector('canvas'),c=cv&&cv.getContext('2d');
  if(!c){done();return}
  const mark=root.querySelector('.imark');
  scrollTo(0,0);setTimeout(done,MAX_WAIT+4000);
  let ready=false,rate=1,clock=0,exit=null,last=0;
  const hero=new Promise(ok=>{const i=new Image();i.onload=i.onerror=ok;i.src='/img/hero-front.webp'});
  Promise.race([Promise.all([hero,document.fonts&&document.fonts.ready]),new Promise(ok=>setTimeout(ok,MAX_WAIT))]).then(()=>ready=true);
  root.addEventListener('click',()=>rate=2.4);

  const frame=now=>{
    if(over)return;
    const dt=last?Math.min(50,now-last):16;last=now;clock+=dt*rate;
    const W=innerWidth,Hh=innerHeight,dpr=Math.min(2,devicePixelRatio||1);
    if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(Hh*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(Hh*dpr)}
    c.setTransform(dpr,0,0,dpr,0,0);
    if(exit===null&&ready&&clock>MIN_SHOW)exit=clock;
    const x=exit===null?0:clock-exit;
    const open=io(clamp((x-250)/600)),grow=io(clamp((x-800)/1250));
    const h0=Math.min(Hh*.66,W*1.1,460),r0=h0/2.8,top=(Hh-h0)/2;
    const cx=W/2,r=mix(r0,W/2+40,grow),sy=mix(top+r0,-40,grow),by=mix(top+h0,Hh+40,grow);
    const arch=o=>{c.beginPath();c.moveTo(cx-r-o,by+o);c.lineTo(cx-r-o,sy);c.arc(cx,sy,r+o,Math.PI,Math.PI*2);c.lineTo(cx+r+o,by+o)};

    c.globalCompositeOperation='source-over';c.globalAlpha=1;
    c.fillStyle='#FBF6F0';c.fillRect(0,0,W,Hh);
    if(open>0){c.globalCompositeOperation='destination-out';c.globalAlpha=open;arch(0);c.closePath();c.fill();c.globalCompositeOperation='source-over';c.globalAlpha=1}
    root.style.background='none';

    // إطار مزدوج بيترسم من الناحيتين ويتقابل في قمة القوس
    const p=io(clamp((clock-120)/1400));
    c.strokeStyle='#DBA24F';c.fillStyle='#DBA24F';
    [[0,1.6],[14,.8]].forEach(([o,lw])=>{
      const L=2*(by+o-sy)+Math.PI*(r+o),l=p*L/2;
      if(l<=0)return;arch(o);c.lineWidth=lw;c.setLineDash([l,Math.max(0,L-2*l),l,0]);c.stroke()});
    c.setLineDash([]);
    // نقش خرز بين الخطين
    const side=by-sy,R=r+7,L=2*side+Math.PI*R,n=Math.round(L/15);
    for(let i=1;i<n;i++){const d=i*L/n;if(Math.min(d,L-d)>p*L/2)continue;
      let X,Y;if(d<side){X=cx-R;Y=by-d}else if(d<side+Math.PI*R){const a=Math.PI+(d-side)/R;X=cx+R*Math.cos(a);Y=sy+R*Math.sin(a)}else{X=cx+R;Y=sy+(d-side-Math.PI*R)}
      const s=i%4?1.2:2.6;c.beginPath();c.moveTo(X,Y-s);c.lineTo(X+s,Y);c.lineTo(X,Y+s);c.lineTo(X-s,Y);c.fill()}

    const out=io(clamp(x/420));
    mark.style.opacity=1-out;mark.style.transform=`translateY(${-18*out}px)`;
    if(x>1100)H.classList.add('intro-go');
    if(x>2080){done();return}
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
});
})();
