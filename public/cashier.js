
let C={},SV=[],BR=[],BK=[],BKL=null,STF=[],tab=1,me,BID=0,BKID=0;
let BKF={mode:'up',day:'',q:''};const BKD={mode:'up',day:'',q:''};
const curBr=()=>me.role=='admin'?BID:me.branch_id;
let CT=[],SQ='',SCAT='';
const cname=k=>{const c=CT.find(x=>x.key==k);return c&&(c.name_ar||c.name_en)?(L=='ar'?c.name_ar||c.name_en:c.name_en||c.name_ar):t(k)};
/* New-booking strip: a pending booking that arrives while this screen is open gets a strip with a WhatsApp button, so the cashier can ask the client to confirm at once.
   SEEN = every booking id already shown (first load = nothing is new); NB = new pending ids still waiting. Only the cashier/admin moves a booking to "confirmed" (the status box in the list). */
let SEEN=null,NB=[];
const setBK=b=>{BK=b;if(SEEN)BK.forEach(x=>{if(x.status=='pending'&&!SEEN.has(x.id))NB.unshift(x.id)});SEEN=new Set([...(SEEN||[]),...BK.map(x=>x.id)]);NB=NB.filter(id=>BK.some(x=>x.id==id&&x.status=='pending'))};
const waBtn=(x,c='')=>`<a class="btn wa sm ${c}" target=_blank rel=noopener href="${esc(waLink(x,'q'))}">${I('message-circle')} ${t('waAsk')}</a>`;
/* Services booked together in one request are separate rows (client_ref, client_ref-2, ...). Group them so the cashier gets ONE strip and ONE WhatsApp message with every time slot.
   Key = client_ref without its -2/-3/-4 suffix; rows without a client_ref fall back to same phone + day + name. */
const grpKey=x=>x.client_ref?String(x.client_ref).replace(/-[2-4]$/,''):x.phone+'|'+x.date+'|'+x.name;
const nbGroups=()=>{const m=new Map();NB.map(id=>BK.find(x=>x.id==id)).filter(Boolean).forEach(x=>{const k=grpKey(x);m.has(k)||m.set(k,[]);m.get(k).push(x)});return[...m.values()].map(l=>l.sort((a,b)=>(a.start_min||0)-(b.start_min||0)||a.id-b.id))};
const nbHtml=()=>{const g=nbGroups();return g.slice(0,3).map(l=>{const x=l[0],sv=l.map(y=>`${esc(L=='ar'?y.sa:y.se)} <bdi dir=ltr>${esc(bkRange(y))}</bdi>`).join(' + '),href=l.length>1?waGrpLink(l):waLink(x,'q');return`<div class=nbi><span class=nbt>${I('bell')} <b>${t('nbNew')}:</b> ${esc(x.name)} · ${esc(x.date)} · ${sv}</span><a class="btn wa sm" target=_blank rel=noopener href="${esc(href)}">${I('message-circle')} ${t('waAsk')}</a><button class=ib aria-label="${t('closeBtn')}" data-click=nbx data-a="${esc(JSON.stringify(l.map(y=>y.id)))}">${I('x')}</button></div>`}).join('')+(g.length>3?`<button class="btn sm o" type=button data-click=c3>+${g.length-3} ${t('nbMore')}</button>`:'')};
const ci=k=>{const c=CT.find(x=>x.key==k);return(c&&c.icon)||(SITE.categories||{})[k]||(k=='product'?'shopping-bag':'sparkles')};
const src=s=>safeImg(s.img);
async function load(){const[p,b,st]=await Promise.all([api('public'),api('bookings?'+bkQuery(BKD)),api('staff').catch(()=>[])]);SV=p.services;CT=p.categories||[];BR=p.branches;setBK(b);STF=st;sfl()}
const elig=()=>{const sts=[...new Set(cur().filter(s=>s.cat!='product').map(s=>s.station||s.cat))];return STF.filter(x=>x.branch_id==curBr()&&(!sts.length||(x.skills||'').split(',').some(c=>sts.includes(c))))};
const sfl=()=>{const o=O(elig(),x=>`<option value=${+x.id}>${esc(x.name)}</option>`);[[sf,'staffPick'],[sf2,'staffMore'],[sf3,'staffMore']].forEach(([e,k])=>{const c=e.value;e.innerHTML=`<option value="">${t(k)}</option>`+o;e.value=c});sfs()};
const sfs=()=>{if(!sf.value)sf2.value='';if(!sf2.value)sf3.value='';sf2.style.display=sf.value?'':'none';sf3.style.display=sf2.value?'':'none'};
const sfv=()=>[sf.value,sf2.value,sf3.value].filter(Boolean);
const dsc=()=>{const v=+dv.value||0,m=sum();if(v<=0)return 0;return dt.value=='pct'?Math.round(m*Math.min(v,100))/100:Math.min(m,v)};
guard(['cashier','admin'],async u=>{me=u;await load();BID=u.role=='admin'?(BR[0]&&BR[0].id)||0:u.branch_id;if(u.role=='admin')await loadBK();if(u.role=='admin'){bsel.classList.remove('hide');bsel.innerHTML=O(BR,b=>`<option value=${b.id}>${nm(b)}</option>`);bsel.value=BID}else{dt.parentElement.classList.add('hide')}sfl();app.classList.remove('hide');applyLang();let LP;poll(async()=>{const p=await api('pending');notifyNew(p.pending);const k=p.pending+'/'+p.last;if(k!=LP){LP=k;await load();render()}},45000)});
const cur=()=>SV.filter(s=>C[s.id]),sum=()=>cur().reduce((a,s)=>a+s.price*C[s.id],0);
function render(){sfl();const b=BR.find(x=>x.id==(me.role=='admin'?BID:me.branch_id)),pend=BK.filter(x=>x.status=='pending').length;const lk=BKID&&BK.find(y=>y.id==BKID);if(BKID&&(!lk||!C[lk.service_id]))BKID=0;
{const h=nbHtml();nb.innerHTML=h;nb.hidden=!h}who.textContent=t(me.role=='admin'?'admin':'cashier')+' - '+me.name+(b&&me.role!='admin'?' ('+nm(b)+')':'');bz.innerHTML=I('receipt')+' '+t('zrep');bd.textContent=pend||'';bd.hidden=!pend;
t1.className=tab==1?'on':'';t2.className=tab==2?'on':'';t1.innerHTML=I('layout-dashboard')+' '+t('services');t2.innerHTML=I('shopping-bag')+' '+t('product');
{const base=SV.filter(s=>(s.cat=='product')==(tab==2)&&!s.group),ks=[...new Set(base.map(s=>s.cat))];if(SCAT&&!ks.includes(SCAT))SCAT='';
cch.innerHTML=ks.length>1?O([''].concat(ks),k=>`<button type=button class="cchip ${k==SCAT?'on':''}" data-click=cCat data-a="${esc(JSON.stringify([k]))}">${k?I(ci(k)):''}${k?esc(cname(k)):t('allCats')}</button>`):'';
const qq=SQ.trim().toLowerCase(),list=base.filter(s=>(!SCAT||s.cat==SCAT)&&(!qq||nm(s).toLowerCase().includes(qq)));cq.placeholder=t('findItem');
g.innerHTML=list.length?O(list,s=>`<button type=button class="tl ${C[s.id]?'in':''}" data-click=c13 data-a="${esc(JSON.stringify([s.id]))}"><div class=ph>${src(s)?`<img src="${esc(src(s))}" alt>`:I(ci(s.cat),'big')}</div>${C[s.id]?`<span class=qb>${C[s.id]}</span>`:''}<div class=pb><h5>${nm(s)}</h5><span class=pp>${money(s.price)}</span></div></button>`):`<div class=em style="grid-column:1/-1">${I('search')}<span>${t('noRes')}</span></div>`}
ch.innerHTML=I('shopping-cart')+' '+t('cart');
items.innerHTML=(BKID&&lk?`<div class=row><b class=sp>${t('forBk')}: ${esc(lk.name)}</b><button class=ib aria-label="${t('del')}" data-click=c20>${I('x')}</button></div>`:'')+(!cur().length?`<div class=em>${I('shopping-cart')}<span>${t('empty')}</span></div>`:O(cur(),s=>`<div class=row><div class=ph>${src(s)?`<img src="${esc(src(s))}" alt>`:I(ci(s.cat))}</div><div class=sp><b>${nm(s)}</b><small>${money(s.price)}${s.cat=='product'?'':' · '+t('oneSession')}</small><span class=q><button aria-label="+" data-click=c14 data-a="${esc(JSON.stringify([s.id]))}">${I('plus')}</button><span>${C[s.id]}</span><button aria-label="-" data-click=c15 data-a="${esc(JSON.stringify([s.id]))}">${I('minus')}</button></span></div><button class=ib aria-label="${t('del')}" data-click=c16 data-a="${esc(JSON.stringify([s.id]))}">${I('x')}</button></div>`));
tt.textContent=money(sum()-dsc());dt.options[0].text=t('discEgp');dt.options[1].text=t('discPct');dv.placeholder=t('discL');sf.options[0].text=t('staffPick');sf2.options[0].text=sf3.options[0].text=t('staffMore');sfs();pm.options[0].text=t('cash');pm.options[1].text=t('card');
bc.innerHTML=I('trash-2')+' '+t('clear');bp.innerHTML=I('printer')+' '+t('print');bpay.innerHTML=I('credit-card')+' '+t('pay');bpay.disabled=!cur().length;
pmseg.innerHTML=['cash','card'].map(k=>`<button type=button class="${pm.value==k?'on':''}" data-click=pmSet data-a="${esc(JSON.stringify([k]))}">${I(k=='cash'?'tag':'credit-card')} ${t(k)}</button>`).join('');
const n=Object.values(C).reduce((a,x)=>a+x,0);cbn.textContent=n?t('itemsN').replace('{n}',n):t('cart');cbt.textContent=money(sum()-dsc());cbv.textContent=t('viewCart');if(!n)document.body.classList.remove('cartopen')}
const mkBook=()=>manualModal({branch:me.role=='admin'?BID:me.branch_id,services:SV,done:async()=>{await load();showBK()}});
/* Booking status control. Admin (on this screen): all statuses. Cashier: may only confirm a pending booking (server rule); never cancel / no-show / reopen. */
const bkSt=x=>{const opt=ss=>O(ss,s=>`<option value=${s} ${s==x.status?'selected':''}>${t(s)}</option>`),a=`data-change=c18 data-a="${esc(JSON.stringify([x.id]))}"`;
if(me.role=='admin')return `<select aria-label="${t('cstat')}" ${a}>${opt(['pending','confirmed',...(x.status=='done'?['done']:[]),'cancelled','no_show'])}</select>`;
return x.status=='pending'?`<select aria-label="${t('cstat')}" ${a}>${opt(['pending','confirmed'])}</select>`:`<span class="pill ${esc(x.status)}">${t(x.status)}</span>`};
/* Cashier bookings: today + upcoming only (never past), cancelled hidden, sorted by appointment time. Filters: all upcoming / today / one day / search. */
const bkQuery=f=>{const p=new URLSearchParams({order:'appt',skip:'cancelled',from:cairoDay(0)});if(me&&me.role=='admin'&&BID)p.set('branch',BID);if(f.mode=='day'){const d=f.day||cairoDay(0);p.set('from',d);p.set('to',d)}if(f.q)p.set('q',f.q);return p.toString()};
const loadBK=async()=>{setBK(await api('bookings?'+bkQuery(BKD)))};
const bkTable=a=>a.length?`<div class=bkl>${O(a,x=>`<div class="bki ${x.status=='pending'?'pd':''}"><div class=tm><b>${esc(x.time)}</b><small>${esc(x.date)}</small></div><div class=who2><b>${esc(x.name)}</b><small dir=ltr style="text-align:start">${esc(x.phone)}</small><small>${esc(L=='ar'?x.sa:x.se)}</small>${x.note?`<small>${esc(x.note)}</small>`:''}</div><div class=ac2>${bkSt(x)}${x.status=='pending'?waBtn(x):''}${['pending','confirmed'].includes(x.status)&&x.date<=cairoDay(0)?`<button class="btn sm" data-click=c19 data-a="${esc(JSON.stringify([x.id]))}">${I('credit-card')} ${t('payBk')}</button>`:''}</div></div>`)}</div>${a.length>=200?`<p class=hint>${t('bkMore')}</p>`:''}`:`<div class=em>${I('calendar-days')}<span>${t('bkEmpty')}</span></div>`;
const bkBar=()=>{const td=cairoDay(0),up=BKF.mode=='up',tdy=BKF.mode=='day'&&BKF.day==td;return`<button class="btn sm ${up?'':'o'}" type=button data-click=bkUp>${t('bkUp')}</button><button class="btn sm ${tdy?'':'o'}" type=button data-click=bkToday>${t('bkToday')}</button><input type=date id=bkd min="${td}" value="${BKF.mode=='day'?esc(BKF.day):''}" data-change=bkDay aria-label="${t('date')}"><input id=bkq maxlength=40 placeholder="${t('searchBk')}" value="${esc(BKF.q)}" data-keydown=bkQ><button class="btn sm" type=button data-click=bkGo>${t('show')}</button>`};
const bkSync=()=>{const e=document.getElementById('bkq');if(e)BKF.q=e.value.trim()};
const bkRun=()=>act(async()=>{BKL=await api('bookings?'+bkQuery(BKF));const b=document.getElementById('bkb'),l=document.getElementById('bkl');if(b)b.innerHTML=bkBar();if(l)l.innerHTML=bkTable(BKL)});
const showBK=()=>{BKF={mode:'up',day:'',q:''};BKL=null;modal(`<button class=btn data-click=c17>${I('plus')} ${t('manualBk')}</button><div class=bkbar id=bkb>${bkBar()}</div><div id=bkl>${bkTable(BK)}</div>`)};
H.bkUp=function(){bkSync();BKF.mode='up';BKF.day='';bkRun()};
H.bkToday=function(){bkSync();BKF.mode='day';BKF.day=cairoDay(0);bkRun()};
H.bkDay=function(){bkSync();if(this.value){BKF.mode='day';BKF.day=this.value<cairoDay(0)?cairoDay(0):this.value}else{BKF.mode='up';BKF.day=''}bkRun()};
H.bkGo=function(){bkSync();bkRun()};
H.bkQ=function(ev){if(ev.key=='Enter'){bkSync();bkRun()}};
const payBk=id=>{const x=[...(BKL||[]),...BK].find(y=>y.id==id);if(!x)return;const s=SV.find(y=>y.id==x.service_id&&y.cat!='product');if(!s){toast(t('bkSvcGone'),'err');return}C={};C[s.id]=1;BKID=x.id;closeM();render()};
const chSt=async(id,el)=>{const v=el.value;if(['cancelled','no_show'].includes(v)&&!await ask(t(v=='cancelled'?'cancelBkQ':'statusQ'),{danger:1,yes:'askOk'})){render();return}if(!await act(async()=>{await api('bookings',{id,status:v},'PATCH');await load();render();return 1},'saved'))render()};
let CR=crypto.randomUUID(),PB=0;
const bq=()=>me.role=='admin'?'?branch='+BID:'';
function pr(o){rc.innerHTML=`<h2>EMAN GAMAL</h2><p>${esc(L=='ar'?o.branch_ar:o.branch_en)} · #${esc(o.receipt_no)}</p><p>${new Date(o.created).toLocaleString()}</p><p>${esc(o.cashier||'')} · ${t(o.method)}</p>`+O(o.items,i=>`<p>${esc(L=='ar'?i.a:i.e)} x${i.n} - ${money(i.p*i.n)}</p>`)+(o.discount>0?`<p>${t('discL')}: -${money(o.discount)}</p>`:'')+(o.staff?`<p>${esc(o.staff)}</p>`:'')+`<h3>${t('total')}: ${money(o.total)}</h3>`+(o.status=='void'?'<p>VOID</p>':'')+`<p><small>${t('unofficial')}</small></p>`;print()}
async function pay(){if(PB)return;const items=Object.entries(C).map(([id,qty])=>({id:+id,qty}));if(!items.length)return;PB=1;try{const dv0=+dv.value||0,o=await api('orders',{items,method:pm.value,client_ref:CR,branch_id:me.role=='admin'?BID:undefined,staff_ids:sfv(),booking_id:BKID||undefined,discount:dv0>0?{type:dt.value,value:dt.value=='pct'?Math.min(dv0,100):Math.min(dv0,sum())}:undefined});CR=crypto.randomUUID();C={};BKID=0;dv.value='';sf.value=sf2.value=sf3.value='';render();load().then(render).catch(()=>{});modal(`<div style=text-align:center><div style=color:#2f8f4f>${I('check','big')}</div><h3>${t('paid')} #${esc(o.receipt_no)}</h3><button class=btn id=rp aria-label="${t('print')}">${I('printer')}</button></div>`);rp.onclick=()=>pr(o)}catch(e){if(e&&e.error=='auth'){location.reload();return}toast(t(errMsg(e)),'err')}PB=0}
async function today(){const r=await act(()=>api('orders/today'+bq()));if(!r)return;modal(`<table>${O(r,o=>`<tr><td>#${esc(o.receipt_no)}</td><td>${new Date(o.created).toLocaleTimeString()}</td><td>${money(o.total)}${o.status=='void'?' (void)':''}</td><td><button class=btn data-r=${+o.id} aria-label="${t('print')}">${I('printer')}</button></td></tr>`)}</table>`);document.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>pr(r.find(x=>x.id==b.dataset.r)))}
const zrow=(k,a,b)=>`<tr><td>${t(k)}</td><td>${a}</td><td>${b}</td></tr>`;
let ZR=null;
async function zr(){ZR=await act(()=>api('zreport'+bq()));if(!ZR)return;const z=ZR;modal(`<div class=zr><h3>${t('zrep')} - ${esc(z.day)}</h3><p>${esc(L=='ar'?z.branch_ar:z.branch_en)}</p><table><tr><th></th><th>${t('ordCount')}</th><th>${t('total')}</th></tr>${zrow('cashTot',z.cash.c,money(z.cash.s))}${zrow('cardTot',z.card.c,money(z.card.s))}<tr><th>${t('total')}</th><th>${z.total.c}</th><th>${money(z.total.s)}</th></tr>${zrow('voidTot',z.void.c,money(z.void.s))}</table><p>${t('firstLast')}: ${z.first?('#'+esc(z.first)+' / #'+esc(z.last)):'-'}</p>${z.byCashier.length?`<h4>${t('byCashier')}</h4><table>${O(z.byCashier,c=>`<tr><td>${esc(c.name||'-')}</td><td>${c.c}</td><td>${money(c.s)}</td></tr>`)}</table>`:''}<div class=acts><button class=btn id=zp>${I('printer')} ${t('print')}</button></div></div>`);zp.onclick=prZ}
function prZ(){const z=ZR;if(!z)return;rc.innerHTML=`<h2>EMAN GAMAL</h2><p>${t('zrep')} · ${esc(z.day)}</p><p>${esc(L=='ar'?z.branch_ar:z.branch_en)}</p><p>${esc(z.by||'')} · ${new Date(z.printed).toLocaleString()}</p><p>${t('cashTot')}: ${z.cash.c} - ${money(z.cash.s)}</p><p>${t('cardTot')}: ${z.card.c} - ${money(z.card.s)}</p><h3>${t('total')}: ${z.total.c} - ${money(z.total.s)}</h3><p>${t('voidTot')}: ${z.void.c} - ${money(z.void.s)}</p><p>${t('firstLast')}: ${z.first?('#'+esc(z.first)+' / #'+esc(z.last)):'-'}</p>`+O(z.byCashier,c=>`<p>${esc(c.name||'-')}: ${c.c} - ${money(c.s)}</p>`);print()}
;if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})

/* Event handlers (CSP: no inline handlers). Dispatched by the delegation block in app.js via data-click / data-change / data-input / data-keydown. */
H.c1=function(event,A){BID=+this.value;C={};BKID=0;SEEN=null;NB=[];sfl();render();loadBK().then(render).catch(()=>{})};/* onchange */
H.c2=function(event,A){setLang()};/* onclick */
H.c3=function(event,A){showBK()};/* onclick */
H.c4=function(event,A){out()};/* onclick */
H.c5=function(event,A){render()};/* onchange */
H.c6=function(event,A){render()};/* oninput */
H.c7=function(event,A){tab=1;SCAT='';render()};/* onclick */
H.c8=function(event,A){tab=2;SCAT='';render()};/* onclick */
H.c9=function(event,A){pay()};/* onclick */
H.c10=function(event,A){today()};/* onclick */
H.c11=function(event,A){zr()};/* onclick */
H.c12=function(event,A){C={};BKID=0;render()};/* onclick */
H.c13=function(event,A){C[A[0]]=(C[A[0]]||0)+1;render()};/* onclick */
H.c14=function(event,A){C[A[0]]++;render()};/* onclick */
H.c15=function(event,A){C[A[0]]--;if(!C[A[0]])delete C[A[0]];render()};/* onclick */
H.c16=function(event,A){delete C[A[0]];render()};/* onclick */
H.c17=function(event,A){mkBook()};/* onclick */
H.c18=function(event,A){chSt(A[0],this)};/* onchange */
H.c19=function(event,A){payBk(A[0])};/* onclick */
H.c20=function(event,A){BKID=0;C={};render()};/* onclick */
H.nbx=function(event,A){NB=NB.filter(i=>!A.includes(i));render()};/* dismiss one strip row */

H.cartT=function(){document.body.classList.toggle('cartopen')};
H.pmSet=function(ev,A){pm.value=A[0];render()};
H.cCat=function(ev,A){SCAT=A[0];render()};
H.cSrch=function(){SQ=this.value;render()};
document.addEventListener('click',e=>{if(document.body.classList.contains('cartopen')&&!e.target.closest('.cart,.cartbar'))document.body.classList.remove('cartopen')});
