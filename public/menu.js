/* menu.js — عرض المنيو (المراية + السلّم). لا يغيّر الحجز: زرار "احجزي" بيستخدم نفس i8 */
(()=>{
let data=[];
const label=x=>{const s=L=='ar'?x.stage_ar:x.stage_en;return s?esc(s):nm(x)};
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.2});
const pickHtml=x=>`<h4>${label(x)}</h4>${x.mins?`<span>${x.mins} ${t('min')}</span>`:''}<strong>${money(x.price)}</strong><button class=btn data-click=i8 data-a="${esc(JSON.stringify([x.id]))}">${t('bookNow')}</button>`;
function paint(){
  const q=Q.trim().toLowerCase(),list=P.services.filter(s=>isTop(s)&&(!cat||s.cat==cat)&&(!q||hit(s,q)));
  g.className='mw';io.disconnect();
  if(!list.length)return;
  data=list.map(s=>s.stages&&s.stages.length?[...s.stages].sort((a,b)=>a.price-b.price):[s]);
  g.innerHTML=list.map((s,i)=>{const o=data[i],max=Math.max(...o.map(x=>+x.price))||1;
    return `<article class=world data-w=${i}><figure class=arch>${src(s)?`<img loading=lazy alt="${nm(s)}" src="${esc(src(s))}">`:I(ci(s.cat),'big')}</figure><h3>${nm(s)}</h3>${o.length>1?`<div class=ladder role=radiogroup aria-label="${nm(s)}">${o.map((x,j)=>`<button type=button role=radio aria-checked=${!j} data-r=${j} aria-label="${label(x)}" style="--h:${x.price/max}">${+x.price}</button>`).join('')}</div>`:'<br>'}<div class=pick aria-live=polite>${pickHtml(o[0])}</div></article>`}).join('');
  g.querySelectorAll('.world').forEach(e=>io.observe(e));
}
function choose(b){
  if(!b||b.getAttribute('aria-checked')=='true')return;
  const w=b.closest('.world'),p=w.querySelector('.pick');
  w.querySelectorAll('[data-r]').forEach(x=>x.setAttribute('aria-checked',x==b));
  p.classList.remove('sw');p.innerHTML=pickHtml(data[w.dataset.w][b.dataset.r]);void p.offsetWidth;p.classList.add('sw');
}
g.addEventListener('click',e=>choose(e.target.closest('[data-r]')));
/* سحب على السلّم */
g.addEventListener('pointermove',e=>{if(!e.buttons&&e.pointerType=='mouse')return;const l=e.target.closest('.ladder');if(!l)return;const h=document.elementFromPoint(e.clientX,e.clientY);const b=h&&h.closest('[data-r]');if(b&&l.contains(b))choose(b)});
const base=render;render=function(){base();paint()};
if(P.services.length)paint();
})();
