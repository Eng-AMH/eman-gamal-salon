
const fh=m=>{if(m>=1440)return t('hMid');const h=Math.floor(m/60),n=m%60,h12=h%12||12;return h12+(n?':'+String(n).padStart(2,'0'):'')+' '+t(h<12?'hAm':'hPm')},brHrs=b=>{const a=fh(b.open_min??600),c=fh(b.close_min??1320),d=b.off_day;return d==null||d===''?t('hoursFmt').replace('{a}',a).replace('{b}',c):t('hoursOffFmt').replace('{a}',a).replace('{b}',c).replace('{d}',t(['sun','mon','tue','wed','thu','fri','sat'][+d]))};
const mm0=v=>{const a=String(v||'0:0').split(':');return (+a[0]||0)*60+(+a[1]||0)};
let P={branches:[],services:[]},cat='',W={},S=1,Q='';
const toggleSearch=()=>{sb.hidden=!sb.hidden;if(!sb.hidden)q.focus();else{Q='';q.value='';render()}};
const CI=SITE.categories;
const FT=SITE.features;
const RV=SITE.reviews; /* real reviews only: edit in content.js */
/* categories come from the API (editable in /admin); content.js icons are only the fallback */
const catList=()=>((P.categories&&P.categories.length)?P.categories:Object.keys(CI).map(k=>({key:k}))).filter(c=>c.key!='product');
const ci=k=>{const c=(P.categories||[]).find(x=>x.key==k);return(c&&c.icon)||CI[k]||'sparkles'};
const cn=c=>(c.name_ar||c.name_en)?(L=='ar'?c.name_ar||c.name_en:c.name_en||c.name_ar):t(c.key);
const isTop=s=>s.cat!='product'&&!s.parent_id;
const bookable=s=>s.cat!='product'&&!s.group;
const hit=(s,q)=>nm(s).toLowerCase().includes(q)||(s.stages||[]).some(x=>nm(x).toLowerCase().includes(q));
const card=(s,ix)=>{const st=s.stages||[],ph=src(s)?`<img ${ix<8?'fetchpriority=high decoding=async':'loading=lazy decoding=async'} alt="${nm(s)}" src="${esc(src(s))}">`:I(ci(s.cat),'big');
if(!st.length)return `<article class=sc><div class=ph>${ph}</div><div class=bd><h4>${nm(s)}</h4><div class=mt><span>${I('clock')} ${s.mins} ${t('min')}</span><span>${I('tag')} <b>${money(s.price)}</b></span></div><button class="btn sm" data-click=i8 data-a="${esc(JSON.stringify([s.id]))}">${t('bookNow')}</button></div></article>`;
const mn=Math.min(...st.map(x=>x.price));
return `<article class=sc><div class=ph>${ph}</div><div class=bd><h4>${nm(s)}</h4><div class=mt><span>${I('tag')} <small class=from>${t('startsFrom')}</small> <b>${money(mn)}</b></span></div><button class="btn sm" data-click=i8 data-a="${esc(JSON.stringify([st[0].id]))}">${t('chooseStage')}</button><details class=stg><summary>${t('stages')} (${st.length})</summary><ul>${O(st,x=>`<li><span><b>${nm(x)}</b><small>${x.mins?x.mins+' '+t('min')+' · ':''}${money(x.price)}</small></span><button class="btn sm" data-click=i8 data-a="${esc(JSON.stringify([x.id]))}">${t('bookNow')}</button></li>`)}</ul></details></div></article>`};
const src=s=>safeImg(s.img);
const show=v=>{document.querySelector('header.nav').classList.remove('open');hv.hidden=v!='h';bv.hidden=v!='b';if(v=='b')scrollTo(0,0)};
function render(){q.placeholder=t('searchPh');document.querySelectorAll('.lb2').forEach(e=>e.textContent=L=='ar'?'EN':'عربي');const used=new Set(P.services.filter(isTop).map(s=>s.cat)),cl=catList().filter(c=>used.has(c.key));if(cat&&!used.has(cat))cat='';
cats.innerHTML=O([{key:'all'},...cl],c=>`<button aria-pressed="${c.key==(cat||'all')}" class="${c.key==(cat||'all')?'on':''}" data-click=i7 data-a="${esc(JSON.stringify([c.key=='all'?'':c.key]))}">${I(c.key=='all'?'layout-grid':ci(c.key))}<span>${c.key=='all'?t('all'):esc(cn(c))}</span></button>`);
g.innerHTML=O(P.services.filter(s=>isTop(s)&&(!cat||s.cat==cat)&&(!Q||hit(s,Q.trim().toLowerCase()))),card);
ft.innerHTML=O(FT,([i,a,b])=>`<div>${I(i)}<b>${t(a)}</b><small>${t(b)}</small></div>`);
if(!RV.length){document.getElementById('reviews')&&document.getElementById('reviews').remove();document.querySelectorAll('a[href="#reviews"]').forEach(e=>e.remove())}else rv.innerHTML=O(RV,r=>`<div class=rc><span class=q>${I('quote','big')}</span><p>${L=='ar'?r.a:r.e}</p><div class=stars>${I('star').repeat(5)}</div><div><b>${r.n}</b><small>${r.s}</small></div></div>`);
cg.innerHTML=O(P.branches,b=>`<div class=cc><h4>${nm(b)}</h4>${b.address?`<p>${I('map-pin')} ${esc(b.address)}</p>`:''}${b.phone?`<p>${I('phone')} <span dir=ltr>${esc(b.phone)}</span></p>`:''}<p>${I('clock')} ${brHrs(b)}</p>${b.map_url?`<p>${I('map-pin')} <a href="${esc(b.map_url)}" target=_blank rel=noopener>${t('mapLink')}</a></p>`:''}<div class=row2><button class="btn sm" data-click=i9 data-a="${esc(JSON.stringify([b.id]))}">${t('bookBranch')}</button>${b.phone?`<a class="btn sm o" href="https://wa.me/${esc(b.phone.replace(/\D/g,'').replace(/^0/,'20'))}" target=_blank rel=noopener>${I('message-circle')} ${t('whatsapp')}</a><a class="btn sm o" href="tel:${esc(b.phone)}">${I('phone')} ${t('call')}</a>`:''}</div></div>`);
const ST=P.settings||{},sl=[[ST.insta,'Instagram'],[ST.fb,'Facebook'],[ST.wa?'https://wa.me/'+ST.wa:'','WhatsApp']].filter(x=>x[0]);soc.innerHTML=sl.length?`<h4>${t('social')}</h4><div class=row2>`+O(sl,([u,n])=>`<a class="btn sm o" href="${esc(u)}" target=_blank rel=noopener>${n}</a>`)+'</div>':'';
if(!bv.hidden)wiz()}
function book(id){W={services:[id||(P.services.find(bookable)||{}).id].filter(Boolean),branch:(P.branches[0]||{}).id,date:'',time:'',name:'',phone:'',cref:crypto.randomUUID(),busy:0};S=1;show('b');wiz()}
const br0=()=>P.branches.find(x=>x.id==W.branch)||{};
function wiz(){const st=['stService','stDate','stTime','stInfo','stConfirm'];
const sl=P.services.filter(bookable),sel=W.services.map(id=>sl.find(x=>x.id==id)).filter(Boolean),br=P.branches.find(x=>x.id==W.branch)||{};
const tot=sel.reduce((a,x)=>a+(+x.price||0),0),dur=sel.reduce((a,x)=>a+(+x.mins||30),0),hm=m=>String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const svList=ed=>`<div class=svl>${O(sel,x=>`<div class=svi><span><b>${nm(x)}</b><small>${x.mins||30} ${t('min')} · ${money(x.price||0)}</small></span>${ed?`<button type=button class=lnk aria-label="${t('del')}" data-click=sRm data-a="${esc(JSON.stringify([x.id]))}">${I('x')}</button>`:''}</div>`)}${sel.length>1?`<p class=svt><b>${t('total')}: ${money(tot)}</b> · ${dur} ${t('min')}</p><small>${t('chainNote')}</small>`:''}</div>`;
const rest=sl.filter(x=>!W.services.includes(x.id)),addSel=rest.length&&sel.length<4?`<label for=wa>${t('addSvc')}</label><select id=wa data-change=i10><option value="">${sel.length?'+ ':''}${t(sel.length?'addSvc':'reqService')}</option>${O(rest,s=>`<option value=${s.id}>${nm(s)}</option>`)}</select>`:'';
const svSel=svList(1)+addSel;
const body=[
()=>`<label for=wb>${t('branch')}</label><select id=wb data-change=i11>${O(P.branches,b=>`<option value=${b.id} ${b.id==W.branch?'selected':''}>${nm(b)}</option>`)}</select>${svSel}`,
()=>`${svList(0)}<label for=wd>${t('date')}</label><input id=wd type=date value="${esc(W.date)}" min="${cairoDay()}" max="${cairoDay((P.settings||{}).maxdays||60)}" data-change=i12>`,
()=>`<div class=slots>${O(W.slots||[],x=>`<button aria-pressed="${x.t==W.time}" class="btn ${x.t==W.time?'':'s'} ${x.free<=0?'full':''}" ${x.free<=0?'disabled aria-label="'+x.t+' '+t('slotFull')+'"':''} data-click=i13 data-a="${esc(JSON.stringify([x.t]))}">${x.free<=0?I('lock'):''}<b>${x.t}</b>${x.free>0&&x.cap>1&&x.left<x.cap?`<small>${t('slotLeft')} ${x.left}</small>`:''}</button>`)}</div>${(W.slots||[]).some(x=>x.free<=0)?`<p class=slg>${I('lock')} ${t('slotLegend')}</p>`:''}${(W.slots||[]).every(x=>x.free<=0)?`<p class=slg role=status>${I('calendar-days')} ${t('why'+(W.why||'None'))}</p>`:''}`,
()=>`<label for=wn>${t('name')}</label><input id=wn autocomplete=name value="${esc(W.name)}" data-input=i14><label for=wp>${t('phone')}</label><input id=wp type=tel autocomplete=tel value="${esc(W.phone)}" data-input=i15><label class=cons><input type=checkbox ${W.consent?'checked':''} data-change=i16> <span>${t('consent')} <a href=/privacy.html target=_blank rel=noopener>${t('privacy')}</a></span></label>`,
()=>{let tt=mm0(W.time);return `<div class=sum>${O(sel,x=>{const s0=Math.ceil(tt/30)*30;tt=s0+(+x.mins||30);return `<p>${I('scissors')} ${nm(x)} - ${money(x.price||0)}${sel.length>1?` <small dir=ltr>(${hm(s0)})</small>`:''}</p>`})}${sel.length>1?`<p><b>${t('total')}: ${money(tot)}</b></p>`:''}<p>${I('store')} ${nm(br)}</p><p>${I('calendar-days')} ${esc(W.date)}</p><p>${I('clock')} ${esc(W.time)}</p><p>${I('user')} ${esc(W.name)}</p><p>${I('phone')} ${esc(W.phone)}</p></div>`}][S-1]();
wz.innerHTML=`<button class=lnk data-click=i1>${I('arrow-right')} ${t('cServ')}</button><h2>${I('calendar-days')} ${t('bookTitle')}</h2><p>${t('bookSub')}</p><div class=steps>${O(st,(k,i)=>`<span ${i+1==S?'aria-current=step':''} class="${i+1<S?'dn':i+1==S?'cu':''}"><i>${i+1<S?I('check'):i+1}</i><small>${t(k)}</small></span>`)}</div>${body}<p id=fe role=alert aria-live=polite style="color:#B23A32"></p><div class=nv><button class="btn s" data-click=i17 ${S==1?'hidden':''}>${I('arrow-right')}</button><button class=btn data-click=i18>${I('arrow-left')} ${S==5?t('confirmBooking'):t('next')}</button></div>`}
/* same rule as the server's normPhone: Egyptian mobile (01[0125] + 8 digits, with/without 0 or +20) or an international number */
const phOK=v=>{const d=dg(v).replace(/[^\d+]/g,'').replace(/^\+/,'').replace(/^00/,'');return /^0?1[0125]\d{8}$/.test(d)||/^201[0125]\d{8}$/.test(d)||(/^\d{8,15}$/.test(d)&&!/^0/.test(d))};
/* which field is missing/wrong on the current step (empty string = fine) so the message names it instead of a generic "fill every field" */
const stepErr=()=>[W.services.length&&W.branch?'':'needSvc',W.date?'':'needDate',W.time?'':'needTime',W.name.trim().length<2?'needName':!phOK(W.phone)?'needPhone':!W.consent?'needConsent':'',''][S-1];
async function go(d){if(d>0){const er=stepErr();if(er){fe.textContent=t(er);const f=er=='needName'?'wn':er=='needPhone'?'wp':'';if(f)document.getElementById(f).focus();return}if(S==5)return send()}S+=d;if(S==3)await slots();wiz()}
async function slots(){try{const r=await api(`slots?branch=${W.branch}&service=${W.services.join(',')}&date=${esc(W.date)}&why=1`);W.slots=r.slots||[];W.why=r.why||''}catch(e){W.slots=[];W.why='Err'}if(!((W.slots.find(x=>x.t==W.time)||{}).free>0))W.time=''}
const getTs=()=>new Promise((res,rej)=>{const k=P&&P.settings&&P.settings.ts;if(!k)return res('');const go=()=>{let d=document.getElementById('tsw');if(!d){d=document.createElement('div');d.id='tsw';d.style.cssText='position:fixed;left:0;right:0;bottom:18%;display:flex;justify-content:center;z-index:9999';document.body.appendChild(d)}d.innerHTML='';window.turnstile.render(d,{sitekey:k,appearance:'interaction-only',callback:x=>res(x),'error-callback':()=>rej(),'timeout-callback':()=>rej()})};if(window.turnstile)go();else{const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.onload=go;s.onerror=()=>rej();document.head.appendChild(s)}});
async function send(){if(W.busy)return;W.busy=1;document.querySelectorAll('.nv .btn').forEach(b=>b.disabled=true);try{const ts=await getTs().catch(()=>{throw{error:'forbidden'}});const r=await api('book',{ts,branch_id:W.branch,service_id:W.services[0],service_ids:W.services,date:W.date,time:W.time,name:W.name,phone:dg(W.phone),client_ref:W.cref,consent:true});const wp=waPh(br0().phone),txt=L=='ar'?`أهلاً، أنا ${W.name}. حجزت موعد ${W.date} ${W.time} في ${nm(br0())}. رقم الحجز ${(r.refs||[r.ref]).join(' / ')}. أرجو التأكيد.`:`Hello, I'm ${W.name}. I booked ${W.date} ${W.time} at ${nm(br0())}. Ref ${(r.refs||[r.ref]).join(' / ')}. Please confirm.`;wz.innerHTML=`<div style="text-align:center;padding:3rem"><div style=color:#2F7D55>${I('check','big')}</div><h3>${t('booked')}</h3><p>${t('refNo')}: <b dir=ltr>${esc((r.refs||[r.ref]).join(' / '))}</b></p><p>${esc(W.date)} ${esc(W.time)}</p><div class=row2 style="justify-content:center">${wp?`<a class="btn" target=_blank rel=noopener href="https://wa.me/${esc(wp)}?text=${encodeURIComponent(txt)}">${I('message-circle')} ${t('waConfirm')}</a>`:''}<a class="btn o" href="/b?r=${encodeURIComponent(r.ref||'')}">${t('manageBk')}</a><button class="btn s" data-click=i1>${t('backHome')}</button></div></div>`}catch(e){W.busy=0;const f=e&&e.error=='bad'?e.field:'';if(e&&e.error=='full'){S=3;await slots();wiz();fe.textContent=t('taken')}else if(e&&e.error=='dup'){wiz();fe.textContent=t('dupBk')+(e.ref?' ('+e.ref+')':'')}else if(f=='slot'){S=3;await slots();wiz();fe.textContent=t('badSlot')}else if(f=='service'){S=1;wiz();fe.textContent=t('badSvc')}else if(f){S=4;wiz();fe.textContent=t(({phone:'needPhone',name:'needName',consent:'needConsent'})[f]||'badInput')}else{wiz();fe.textContent=e&&e.error=='rate'?t('busy'):e&&e.error=='bad'?t('badInput'):t('netErr')}}}
const links=[...document.querySelectorAll('.lk a')];
const spy=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)links.forEach(a=>a.classList.toggle('on',a.hash=='#'+e.target.id))}),{rootMargin:'-45% 0px -50% 0px'});
['home','services','about','reviews','contact'].forEach(id=>spy.observe(document.getElementById(id)));
const seo=d=>{try{const o=location.origin,s=d.settings||{},same=[s.insta,s.fb].filter(Boolean),dn=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],hm=m=>String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const cl=document.createElement('link');cl.rel='canonical';cl.href=o+'/';document.head.appendChild(cl);
const g=(d.branches||[]).filter(b=>b.phone||b.address).map(b=>{const x={'@context':'https://schema.org','@type':'BeautySalon',name:'Eman Gamal Beauty Salon - '+(b.name_en||b.name_ar),url:o+'/',image:o+'/img/hero-wide.jpg',logo:o+'/icon-512.png',areaServed:'Damietta, Egypt'};
if(b.phone)x.telephone=b.phone;if(b.address)x.address={'@type':'PostalAddress',streetAddress:b.address,addressCountry:'EG'};if(b.map_url)x.hasMap=b.map_url;if(same.length)x.sameAs=same;
x.openingHoursSpecification=[{'@type':'OpeningHoursSpecification',dayOfWeek:dn.filter((_,i)=>i!=b.off_day),opens:hm(b.open_min??600),closes:hm(b.close_min??1320)}];return x});
if(g.length){const e=document.createElement('script');e.type='application/ld+json';e.textContent=JSON.stringify(g).replace(/</g,'\\u003c');document.head.appendChild(e)}}catch(e){}};
const loadP=()=>api('public').then(d=>{P=d;applyLang();seo(d)}).catch(()=>{const g=document.getElementById('g');if(g)g.innerHTML=`<div class=er><p>${t('loadFail')}</p><button class="btn sm" data-click=retryLoad>${t('retry')}</button></div>`});H.retryLoad=function(){const g=document.getElementById('g');if(g)g.innerHTML='<div class=sk></div><div class=sk></div><div class=sk></div><div class=sk></div>';loadP()};(()=>{try{const e=document.getElementById('pd');if(e&&e.textContent.trim()){P=JSON.parse(e.textContent);e.remove();applyLang();seo(P);return}}catch(x){}loadP()})();

/* Event handlers (CSP: no inline handlers). Dispatched by the delegation block in app.js via data-click / data-change / data-input / data-keydown. */
H.i1=function(event,A){show('h')};/* onclick */
H.i2=function(event,A){setLang()};/* onclick */
H.i3=function(event,A){document.querySelector('header.nav').classList.toggle('open')};/* onclick */
H.i4=function(event,A){toggleSearch()};/* onclick */
H.i5=function(event,A){book()};/* onclick */
H.i6=function(event,A){Q=this.value;render()};/* oninput */
H.i7=function(event,A){cat=A[0];render()};/* onclick */
H.i8=function(event,A){book(A[0])};/* onclick */
H.i9=function(event,A){book();W.branch=A[0];wiz()};/* onclick */
H.i10=function(event,A){const v=+this.value;if(v&&!W.services.includes(v)&&W.services.length<4){W.services.push(v);W.time='';W.slots=null}wiz()};/* onchange: add a service */
H.sRm=function(event,A){W.services=W.services.filter(x=>x!=A[0]);W.time='';W.slots=null;wiz()};
H.i11=function(event,A){W.branch=+this.value};/* onchange */
H.i12=function(event,A){W.date=this.value;W.time=''};/* onchange */
H.i13=function(event,A){W.time=A[0];wiz()};/* onclick */
H.i14=function(event,A){W.name=this.value};/* oninput */
H.i15=function(event,A){W.phone=this.value};/* oninput */
H.i16=function(event,A){W.consent=this.checked};/* onchange */
H.i17=function(event,A){go(-1)};/* onclick */
H.i18=function(event,A){go(1)};/* onclick */

/* ---- content.js: logo images + order/visibility of the sections ---- */
(function(){
document.querySelectorAll('img[data-img]').forEach(i=>{const u=SITE.images[i.dataset.img];if(u)i.src=u});
const hv=document.getElementById('hv'),end=hv&&hv.querySelector('.skip'),lk=document.querySelector('header.nav .lk'),l2=lk&&lk.querySelector('.lk2');
let k=0;
SITE.sections.forEach(x=>{const el=document.getElementById(x.id),a=lk&&lk.querySelector('a[href="#'+x.id+'"]');
 if(!el)return;
 if(!x.show){el.remove();a&&a.remove();return}
 hv.insertBefore(el,end);if(a&&l2)lk.insertBefore(a,l2);
 el.classList.toggle('alt',k++%2==1)});
})();
