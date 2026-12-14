/* motion.js: الهيدر ونهاية الصفحة */
(()=>{
const d=document,H=d.documentElement,q=s=>d.querySelector(s),cl=v=>Math.max(0,Math.min(1,v));
const nav=q('header.nav'),lk=q('#nvl'),about=q('#about'),br=q('#contact'),foot=q('.end-foot');
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const add=(to,tag,c)=>{const e=to.appendChild(d.createElement(tag));e.className=c;return e};
const bar=add(nav,'b','prog'),ind=add(lk,'i','ind');
let hov=null,mag=null,raf=0;
const place=()=>{const a=hov||lk.querySelector('a.on');ind.style.opacity=a?1:0;if(a){ind.style.width=a.offsetWidth+'px';ind.style.translate=a.offsetLeft+'px'}};
lk.addEventListener('pointerover',e=>{const a=e.target.closest('a');if(a){hov=a;place()}});
lk.addEventListener('pointerleave',()=>{hov=null;place()});
new MutationObserver(place).observe(lk,{subtree:true,childList:true,attributeFilter:['class']});
if(!still&&matchMedia('(hover:hover) and (pointer:fine)').matches)d.addEventListener('pointermove',e=>{
  const b=e.target.closest('.nav .btn.sm,.end-btn');if(mag&&mag!==b)mag.style.translate='';mag=b;
  if(b){const r=b.getBoundingClientRect();b.style.translate=`${(e.clientX-r.x-r.width/2)*.18}px ${(e.clientY-r.y-r.height/2)*.25}px`}},{passive:true});
if(!still){H.classList.add('mx');
  new IntersectionObserver((es,o)=>es.forEach(e=>{if(e.isIntersecting){br.classList.add('in');o.disconnect()}}),{rootMargin:'0px 0px -20% 0px'}).observe(br)}
const paint=()=>{raf=0;const vh=innerHeight;
  bar.style.scale=`${cl(scrollY/(H.scrollHeight-vh))} 1`;
  if(still)return;
  const st=about.firstElementChild,r=about.getBoundingClientRect(),p=cl((nav.offsetHeight-r.top)/(r.height-st.offsetHeight));
  st.style.setProperty('--a',cl(p/.5));st.style.setProperty('--t',cl((p-.25)/.55));st.classList.toggle('say',p>.55);
  br.style.setProperty('--q',cl((vh-br.getBoundingClientRect().top)/(vh*.8)));
  const f=foot.getBoundingClientRect();foot.style.setProperty('--f',cl((vh-f.top)/f.height))};
const kick=()=>{raf=raf||requestAnimationFrame(paint)};
addEventListener('scroll',kick,{passive:true});addEventListener('resize',()=>{kick();place()});
new ResizeObserver(()=>{kick();place()}).observe(d.body);d.fonts.ready.then(place);
})();
