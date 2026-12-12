
let BKD=null;
function show(){if(!BKD){res.innerHTML='';return}const b=BKD,st=b.status,cx=['cancelled','no_show'].includes(st),step=st=='done'?3:st=='confirmed'?2:1,tl=cx?[['tlSent','dn'],[st,'xx']]:[['tlSent',step>1?'dn':'cu'],['tlConf',step>2?'dn':step==2?'cu':''],['tlDone',step==3?'cu dn':'']];
const ph=b.bphone?` <a href="tel:${esc(b.bphone)}" dir=ltr>${esc(b.bphone)}</a>`:'';
res.innerHTML=`<div class=tkt><div class=th2><div><b>${esc(L=='ar'?b.svc_ar:b.svc_en)}</b><small dir=ltr style="text-align:start">${esc(rf.value.trim().toUpperCase())}</small></div><span class="pill ${esc(st)}">${t(st)}</span></div><div style="padding:1rem 1rem .4rem"><ol class=tl2>${tl.map(([k,c])=>`<li class="${c}">${t(k)}</li>`).join('')}</ol></div><div class=sum><div class=sr1>${I('store')}<div>${esc(L=='ar'?b.branch_ar:b.branch_en)}</div></div><div class=sr1>${I('calendar-days')}<div>${esc(b.date)}<small dir=ltr style="text-align:start">${esc(b.time)}</small></div></div></div></div>`+(b.can_cancel?`<button class="btn dg" id=cx>${t('cancelBk')}</button>`:(b.auto_cancel?`<p class=callrow>${I('phone')}<span>${t('autoCx')}${ph}</span></p>`:['pending','confirmed'].includes(st)?`<p class=callrow>${I('phone')}<span>${t('cancelCall')}${ph}</span></p>`:''));
const c=document.getElementById('cx');if(c)c.onclick=async()=>{if(!await ask(t('cancelBkQ'),{danger:1,yes:'askOk'}))return;act(async()=>{await api('mybooking/cancel',{ref:rf.value,p4:pf.value});BKD.status='cancelled';BKD.can_cancel=false;show();},'cancelDone',c)}}
window.render=show;
lf.onsubmit=async e=>{e.preventDefault();er.textContent='';try{BKD=await api('mybooking?ref='+encodeURIComponent(rf.value.trim())+'&p4='+encodeURIComponent(dg(pf.value)));show()}catch(x){BKD=null;res.innerHTML='';er.textContent=x&&x.error=='rate'?t('busy'):t('notFound')}};
const q0=new URLSearchParams(location.search).get('r');if(q0)rf.value=q0.slice(0,12);applyLang();

/* Event handlers (CSP: no inline handlers). Dispatched by the delegation block in app.js via data-click / data-change / data-input / data-keydown. */
H.b1=function(event,A){setLang()};/* onclick */
