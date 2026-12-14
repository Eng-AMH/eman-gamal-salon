/* shelf.js — كل قسم رف: السكرول بيحرك كروت الجلسات على نفس قوس الكروت اللي فوق،  */
(()=>{
const g=document.getElementById('g'),still=matchMedia('(prefers-reduced-motion:reduce)'),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
let raf=0;
const kick=()=>{raf=raf||requestAnimationFrame(paint)};
const parts=s=>({pin:s.querySelector('.pin'),h:s.querySelector('h3'),ul:s.querySelector('ul'),li:[...s.querySelectorAll('li')]});
const reset=(s,p)=>{s.classList.remove('on');s.style.height=p.ul.style.height='';s._pos=undefined;[...p.li,...p.li.map(l=>l.firstElementChild)].forEach(e=>e.style.transform='')};
const layout=()=>{g.querySelectorAll('.sgp.shf').forEach(s=>{const p=parts(s);reset(s,p);if(p.li.length<2||still.matches)return;
  s.classList.add('on');const h=Math.max(...p.li.map(l=>l.offsetHeight)),ph=p.pin.offsetHeight;
  const w=p.li[0].offsetWidth,m=Math.max(0,(p.pin.clientWidth-w-48)/2/(w+18)),r=p.li.length-1-2*m;
  if(p.h.offsetHeight+h+64>ph||r<.2){reset(s,p);return}   // الشاشة قصيرة أو الكروت كلها باينة: شبكة عادية
  s._m=m;s._r=r;
  p.ul.style.height=h+'px';s.style.height=ph+r*ph*.6+'px'});kick()};
const paint=()=>{raf=0;let moving=false;g.querySelectorAll('.sgp.on').forEach(s=>{const p=parts(s),n=p.li.length,top=parseFloat(getComputedStyle(p.pin).top)||0;
  const goal=clamp((top-s.getBoundingClientRect().top)/(s.offsetHeight-p.pin.offsetHeight))*s._r+s._m;
  s._pos=s._pos===undefined?goal:s._pos+(goal-s._pos)*.12;if(Math.abs(goal-s._pos)>.002)moving=true;else s._pos=goal;
  const pos=s._pos,dir=document.documentElement.dir=='rtl'?-1:1,w=p.li[0].offsetWidth;
  p.li.forEach((l,i)=>{const d=i-pos,a=Math.abs(d),c=clamp(d,-1,1);
    l.style.transform=`translate3d(${d*(w+18)*dir}px,${Math.min(a,2)**2*14}px,0) rotate(${c*dir*4}deg)`;
    l.firstElementChild.style.transform=`translateX(${-c*dir*4}%) scale(${1+Math.min(a,1)*.1})`});
  s.style.setProperty('--p',(pos-s._m)/s._r)});if(moving)kick()};
g.addEventListener('focusin',e=>{const l=e.target.closest('.sgp.on li');if(!l)return;const s=l.closest('.sgp'),p=parts(s),i=p.li.indexOf(l);
  scrollTo(0,scrollY+s.getBoundingClientRect().top-(parseFloat(getComputedStyle(p.pin).top)||0)+(s.offsetHeight-p.pin.offsetHeight)*clamp((i-s._m)/s._r))});
addEventListener('scroll',kick,{passive:true});
let W=innerWidth,H=innerHeight;addEventListener('resize',()=>{if(innerWidth!==W||Math.abs(innerHeight-H)>110){W=innerWidth;H=innerHeight;layout()}else kick()});
new MutationObserver(layout).observe(g,{childList:true});document.fonts.ready.then(layout);
})();
