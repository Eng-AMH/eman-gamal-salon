/* arrange.js — الكروت بتطلع من تحت بعض وتترص في مكانها مع السكرول (رايح جاي) */
(()=>{
const still=matchMedia('(prefers-reduced-motion:reduce)');
let raf=0;
const kick=()=>{raf=raf||requestAnimationFrame(paint)};
const clamp=v=>Math.max(0,Math.min(1,v));
const paint=()=>{raf=0;const vh=innerHeight,left=document.documentElement.scrollHeight-scrollY-vh;let moving=false;
  document.querySelectorAll('.sgp ul,#cg').forEach(box=>{
    const top=box.getBoundingClientRect().top,W=box.clientWidth;
    [...box.children].forEach((el,i)=>{
      const h=el.offsetHeight;if(!h)return;
      // آخر الصفحة: لازم كل حاجة تكون اترصت
      const goal=still.matches?1:Math.max(clamp((vh-top-el.offsetTop-(i%4)*45)/Math.min(vh*.45,h)),clamp(1-left/(vh*.3)));
      el._p=el._p===undefined?goal:el._p+(goal-el._p)*.14;
      if(Math.abs(goal-el._p)>.002)moving=true;else el._p=goal;
      const r=(1-el._p)**3;
      el.style.zIndex=50-i;
      el.style.transform=r>.001?`translate(${((W-el.offsetWidth)/2-el.offsetLeft)*r}px,${-Math.min(h*.55,220)*r}px) rotate(${(i%2?-5:5)*r}deg)`:'';
    });
  });
  if(moving)kick();
};
addEventListener('scroll',kick,{passive:true});addEventListener('resize',kick);
['g','cg'].forEach(id=>{const n=document.getElementById(id);if(n){new MutationObserver(kick).observe(n,{childList:true});new ResizeObserver(kick).observe(n)}});
kick();
})();
