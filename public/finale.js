(()=>{
const m=document.querySelector('.fin-mark');
if(m)m.innerHTML=[...m.textContent].map((c,i)=>`<span style="--i:${i}">${c}</span>`).join('');
if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
document.documentElement.classList.add('fx');
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.2});
document.querySelectorAll('#about .wrap,#cg,.fin-cta,.fin-mark').forEach(e=>io.observe(e));
})();
