
let BKD=null;
function show(){if(!BKD){res.innerHTML='';return}const b=BKD;res.innerHTML=`<div class=sum><p>${I('scissors')} ${esc(L=='ar'?b.svc_ar:b.svc_en)}</p><p>${I('store')} ${esc(L=='ar'?b.branch_ar:b.branch_en)}</p><p>${I('calendar-days')} ${esc(b.date)} ${esc(b.time)}</p><p><span class="pill ${esc(b.status)}">${t(b.status)}</span></p></div>`+(b.can_cancel?`<button class="btn d" id=cx>${t('cancelBk')}</button>`:(b.auto_cancel?`<p>${t('autoCx')}${b.bphone?` <a href="tel:${esc(b.bphone)}" dir=ltr>${esc(b.bphone)}</a>`:''}</p>`:['pending','confirmed'].includes(b.status)?`<p>${t('cancelCall')}${b.bphone?` <a href="tel:${esc(b.bphone)}" dir=ltr>${esc(b.bphone)}</a>`:''}</p>`:''));const c=document.getElementById('cx');if(c)c.onclick=async()=>{if(!await ask(t('cancelBkQ'),{danger:1,yes:'askOk'}))return;act(async()=>{await api('mybooking/cancel',{ref:rf.value,p4:pf.value});BKD.status='cancelled';BKD.can_cancel=false;show();},'cancelDone',c)}}
window.render=show;
lf.onsubmit=async e=>{e.preventDefault();er.textContent='';try{BKD=await api('mybooking?ref='+encodeURIComponent(rf.value.trim())+'&p4='+encodeURIComponent(dg(pf.value)));show()}catch(x){BKD=null;res.innerHTML='';er.textContent=x&&x.error=='rate'?t('busy'):t('notFound')}};
const q0=new URLSearchParams(location.search).get('r');if(q0)rf.value=q0.slice(0,12);applyLang();

/* Event handlers (CSP: no inline handlers). Dispatched by the delegation block in app.js via data-click / data-change / data-input / data-keydown. */
H.b1=function(event,A){setLang()};/* onclick */
