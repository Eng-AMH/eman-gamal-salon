(()=>{
const m=document.querySelector('.fin-mark');
if(m)m.innerHTML=[...m.textContent].map((c,i)=>`<span style="--i:${i}">${c}</span>`).join('');
if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
document.documentElement.classList.add('fx');
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.2});
document.querySelectorAll('#about .wrap,#cg,.fin-cta,.fin-mark').forEach(e=>io.observe(e));
const io2=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io2.unobserve(e.target)}}),{threshold:.06});
document.querySelectorAll('.fin-grid,.fin-low').forEach(e=>io2.observe(e));
const fn=document.querySelector('.foot.fin');
if(fn&&matchMedia('(hover:hover) and (pointer:fine)').matches)fn.addEventListener('pointermove',e=>{const r=fn.getBoundingClientRect();fn.style.setProperty('--mx',(e.clientX-r.left)+'px');fn.style.setProperty('--my',(e.clientY-r.top)+'px')},{passive:true});
})();
