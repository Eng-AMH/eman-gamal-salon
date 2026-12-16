
const fh=m=>{if(m>=1440)return t('hMid');const h=Math.floor(m/60),n=m%60,h12=h%12||12;return h12+(n?':'+String(n).padStart(2,'0'):'')+' '+t(h<12?'hAm':'hPm')},brHrs=b=>{const a=fh(b.open_min??600),c=fh(b.close_min??1320),d=b.off_day;return d==null||d===''?t('hoursFmt').replace('{a}',a).replace('{b}',c):t('hoursOffFmt').replace('{a}',a).replace('{b}',c).replace('{d}',t(['sun','mon','tue','wed','thu','fri','sat'][+d]))};
const mm0=v=>{const a=String(v||'0:0').split(':');return (+a[0]||0)*60+(+a[1]||0)};
/* "2:30 م" / "2:30 PM" from "14:30" */
const tf=v=>{const m=mm0(v),h=Math.floor(m/60)%24,h12=h%12||12;return h12+':'+String(m%60).padStart(2,'0')+' '+(L=='ar'?(h<12?'ص':'م'):(h<12?'AM':'PM'))};
const loc=()=>L=='ar'?'ar-EG-u-nu-latn':'en';
const dObj=d=>new Date(d+'T12:00:00Z');
const longDate=d=>dObj(d).toLocaleDateString(loc(),{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'});
const wdOf=d=>dObj(d).getUTCDay();
const nowMin=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date()).map(x=>[x.type,x.value]));return (+p.hour%24)*60+ +p.minute};
const isOff=(b,d)=>b&&b.off_day!=null&&b.off_day!==''&&+b.off_day==wdOf(d);
/* open / closed right now (Cairo time), from the branch hours and weekly day off. Holidays set in the admin are not known here. */
const brState=b=>{const o=b.open_min??600,c=b.close_min??1320,n=nowMin();if(isOff(b,cairoDay()))return{k:'off'};if(n>=o&&n<c)return{k:'open',m:c};if(n<o)return{k:'soon',m:o};return{k:'closed',m:o}};

let P={branches:[],services:[]},cat='',W={},S=1,Q='';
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
const src=s=>safeImg(s.img);
const J=a=>esc(JSON.stringify(a));

/* ---------------- catalogue (home page) ---------------- */
const stOf=s=>s.stages||[];
const bookBtn=x=>`<button class="btn sm" data-click=i8 data-a="${J([x.id])}" aria-label="${t('bookNow')}: ${nm(x)}">${t('bookNow')}</button>`;
const pic=(u,lazy)=>u?`<img ${lazy?'loading=lazy ':''}decoding=async alt="" src="${esc(u)}">`:'<span class=cfx></span>';
const tkt=x=>x.disc_pct?`<span class=tkt>-${+x.disc_pct}%</span>${x.disc_until?`<span class=tmr data-until=${+x.disc_until}></span>`:''}`:'';
const sess=(s,x)=>`<li class=ss><span class=sp>${pic(safeImg(x.img)||src(s),1)}${tkt(x)}</span><div><h4>${nm(x)}</h4>${x.mins?`<small>${x.mins} ${t('min')}</small>`:''}<p><b class=price>${x.was?`<s class=was>${money(x.was)}</s> `:''}${money(x.price)}</b>${bookBtn(x)}</p></div></li>`;
/* coverflow of the main services, driven by page scroll */
const cover=list=>`<div class=cv style="--n:${list.length}"><div class=cvs><ul>${O(list,s=>{const st=stOf(s);return `<li data-id=${s.id}>${pic(src(s))}<div class=cvt><h3>${nm(s)}</h3><p>${st.length?`${t('startsFrom')} ${money(Math.min(...st.map(x=>x.price)))}`:money(s.price)}</p>${st.length?`<button type=button class="btn sm" data-ses=${s.id}>${t('chooseStage')}</button>`:bookBtn(s)}</div></li>`})}</ul><div class=cvn><button type=button data-cv=-1 aria-label="${L=='ar'?'السابق':'Previous'}">${I('arrow-right','fl')}</button><span dir=ltr></span><button type=button data-cv=1 aria-label="${L=='ar'?'التالي':'Next'}">${I('arrow-left','fl')}</button></div></div></div>`;
const groups=(list,all)=>O(list.filter(s=>stOf(s).length||all),s=>`<div class="sgp${all?'':' shf'}" id=sv${s.id}><div class=pin><h3>${nm(s)}</h3><ul>${O(stOf(s).length?stOf(s):[s],x=>sess(s,x))}</ul><i class=bar></i></div></div>`);
let cvi=0,swiped=false,cvRaf=0,cvPos=0,cvV=0,cvDrag=0,cvPrev=0,cvEl=null,cvLock=null,cvLockAt=0;
const cvKick=()=>{cvRaf=cvRaf||requestAnimationFrame(cvPaint)};
/* الكروت ماشية على قوس بفيزياء زنبرك: ليها وزن، بتميل مع السرعة وتهدى */
const cvPaint=now=>{cvRaf=0;const cv=document.querySelector('.cv');if(!cv||!cv.offsetWidth){cvPrev=0;return}
const st=cv.firstElementChild,it=[...st.querySelectorAll('li')],n=it.length,r=cv.getBoundingClientRect(),top=parseFloat(getComputedStyle(st).top)||0,total=cv.offsetHeight-st.offsetHeight,p=total>0?Math.max(0,Math.min(1,(top-r.top)/total)):0;
const raw=p*(n-1),k=Math.floor(raw),fr=raw-k,target=k+fr*fr*(3-2*fr),dir=document.documentElement.dir=='rtl'?-1:1,still=matchMedia('(prefers-reduced-motion: reduce)').matches,w=it[0].offsetWidth;
if(cvLock!==null&&(Math.abs(target-cvLock)<.06||now-cvLockAt>1200))cvLock=null;
const goal=(cvLock===null?target:cvLock)+cvDrag;
if(cv!==cvEl){cvEl=cv;cvPos=still?goal:goal+2.2;cvV=0}
if(!cv._t&&r.top<innerHeight*.6)cv._t=now;
if(still){cvPos=goal;cvV=0}else if(cv._t){const dt=cvPrev?Math.min(.04,(now-cvPrev)/1000):.016,K=now-cv._t<1400?34:110;cvV+=((goal-cvPos)*K-cvV*1.8*Math.sqrt(K))*dt;cvPos+=cvV*dt}
const on=Math.max(0,Math.min(n-1,Math.round(cvPos)));cvi=cvLock===null?Math.round(target):cvLock;
const step=.15,R=w*.94/step,sway=Math.max(-5,Math.min(5,cvV*1.6))*dir;
it.forEach((li,i)=>{const d=i-cvPos,a=Math.abs(d),c=Math.max(-1,Math.min(1,d)),t=d*step*dir;
li.style.transform=still?`translateX(${d*w*1.05*dir}px)`:`translate3d(${R*Math.sin(t)}px,${R*(1-Math.cos(t))*1.6}px,0) rotate(${t}rad) scale(${1-Math.min(a,1)*.1}) translateY(-50%) rotate(${sway}deg) translateY(50%)`;
li.style.zIndex=100-Math.round(a*10);li.style.filter=`brightness(${1-Math.min(a,2)*.28})`;li.style.opacity=a>2.6?0:1;li.classList.toggle('on',i==on&&!!(cv._t||still));li.inert=a>2.5;
if(!still&&li.firstElementChild)li.firstElementChild.style.transform=`translateX(${-c*dir*6}%) scale(${1+Math.min(a,1)*.14})`});
const num=st.querySelector('.cvn span'),txt=(on+1)+' / '+n;if(num.textContent!==txt)num.textContent=txt;
if(cv._t&&(Math.abs(goal-cvPos)>.001||Math.abs(cvV)>.005||cvLock!==null)){cvPrev=now;cvKick()}else cvPrev=0};
const cvGo=i=>{const cv=document.querySelector('.cv');if(!cv)return;const st=cv.firstElementChild,n=st.querySelectorAll('li').length;if(n<2)return;i=Math.max(0,Math.min(n-1,i));cvLock=i;cvLockAt=performance.now();cvKick();scrollTo({top:scrollY+cv.getBoundingClientRect().top-(parseFloat(getComputedStyle(st).top)||0)+(cv.offsetHeight-st.offsetHeight)*i/(n-1),behavior:'smooth'})};
(()=>{const g=document.getElementById('g');let x0=null;addEventListener('scroll',cvKick,{passive:true});addEventListener('resize',cvKick);new ResizeObserver(cvKick).observe(g);new MutationObserver(cvKick).observe(g,{childList:true});
const release=()=>{x0=null;cvDrag=0;cvKick()};
['wheel','touchstart'].forEach(v=>addEventListener(v,()=>{cvLock=null},{passive:true}));
g.addEventListener('pointerdown',e=>{swiped=false;cvLock=null;x0=e.target.closest('.cvs')?e.clientX:null});
g.addEventListener('pointermove',e=>{if(x0===null)return;const dx=e.clientX-x0,li=g.querySelector('.cvs li'),dir=document.documentElement.dir=='rtl'?-1:1;if(li&&Math.abs(dx)>6){cvDrag=Math.max(-1,Math.min(1,-dx*dir/(li.offsetWidth*1.1)));cvKick()}});
g.addEventListener('pointerup',e=>{if(x0===null)return;const dx=e.clientX-x0;release();if(Math.abs(dx)<40)return;swiped=true;cvGo(cvi+(dx*(document.documentElement.dir=='rtl'?-1:1)<0?1:-1))});
g.addEventListener('pointercancel',release);
g.addEventListener('pointerleave',()=>{if(x0!==null)release()});
g.addEventListener('dragstart',e=>e.preventDefault());
g.addEventListener('click',e=>{if(!e.target.closest('.cv'))return;const nav=e.target.closest('[data-cv]'),li=e.target.closest('li'),ses=e.target.closest('[data-ses]');if(nav){cvGo(cvi+ +nav.dataset.cv);return}if(swiped||(li&&!li.classList.contains('on'))){e.preventDefault();e.stopPropagation();if(!swiped)cvGo([...li.parentNode.children].indexOf(li));swiped=false;return}const id=ses?ses.dataset.ses:li&&li.dataset.id,to=id&&document.getElementById('sv'+id);if(to&&!e.target.closest('[data-click]'))to.scrollIntoView({behavior:'smooth'})},true)})();
const closeNav=()=>{const n=document.querySelector('header.nav'),m=n&&n.querySelector('.mb');n&&n.classList.remove('open');m&&m.setAttribute('aria-expanded','false')};
const show=v=>{closeNav();hv.hidden=v!='h';bv.hidden=v!='b';const f=document.getElementById('fab');if(f&&v!='h')f.classList.remove('on');if(v=='b')scrollTo(0,0)};
/* "open now" line in the hero: first branch that is open, else when the next one opens */
const heroStatus=()=>{const e=document.getElementById('ho');if(!e||!P.branches.length)return;const sts=P.branches.map(b=>[b,brState(b)]),o=sts.find(x=>x[1].k=='open'),nx=sts.find(x=>x[1].k=='soon')||sts.find(x=>x[1].k=='closed');
if(!o&&!nx){e.hidden=true;return}e.hidden=false;e.classList.toggle('on',!!o);e.lastElementChild.textContent=o?t('heroOpen').replace('{b}',nm(o[0])).replace('{t}',fh(o[1].m)):t('heroClosed').replace('{t}',fh(nx[1].m))};
const ostat=b=>{const s=brState(b);return s.k=='open'?`<span class="ostat on">${t('open_now')}</span>`:s.k=='off'?`<span class=ostat>${t('closedToday')}</span>`:`<span class=ostat>${t('closed_now')}</span>`};
/* write innerHTML only when it really changed: typing in the search box no longer rebuilds the category pills, and an opened stage list stays open while the result list is unchanged */
const put=(el,h)=>{if(el._h===h)return false;el.innerHTML=h;el._h=h;return true};
function render(){q.placeholder=t('searchPh');document.querySelectorAll('[data-al]').forEach(e=>e.setAttribute('aria-label',t(e.dataset.al)));document.querySelectorAll('.lb2').forEach(e=>e.textContent=L=='ar'?'EN':'عربي');const used=new Set(P.services.filter(isTop).map(s=>s.cat)),cl=catList().filter(c=>used.has(c.key));if(cat&&!used.has(cat))cat='';
const list=P.services.filter(s=>isTop(s)&&(!Q||hit(s,Q.trim().toLowerCase())));
const gh=list.length?(Q?'':cover(list))+groups(list,!!Q):P.services.length?`<div class=er><p>${t('noRes')}</p><button class="btn sm s" data-click=i7 data-a="${J(['',1])}">${t('clrSearch')}</button></div>`:null;
if(gh!==null)put(g,gh);
if(!RV.length){document.getElementById('reviews')&&document.getElementById('reviews').remove();document.querySelectorAll('a[href="#reviews"]').forEach(e=>e.remove())}else rv.innerHTML=O(RV,r=>`<div class=rc><span class=q>${I('quote','big')}</span><p>${L=='ar'?r.a:r.e}</p><div class=stars>${I('star').repeat(5)}</div><div><b>${r.n}</b><small>${r.s}</small></div></div>`);
cg.innerHTML=O(P.branches,b=>{const s=brState(b),ar=L=='ar',
msg=s.k=='open'?(ar?'فاتح لحد ':'Open until ')+fh(s.m):s.k=='soon'?(ar?'يفتح النهارده ':'Opens today at ')+fh(s.m):s.k=='off'?t('closedToday'):isOff(b,cairoDay(1))?t('closed_now'):(ar?'يفتح بكرة ':'Opens tomorrow at ')+fh(s.m),
wa=b.phone?b.phone.replace(/\D/g,'').replace(/^0/,'20'):'';
return `<article class="end-row${s.k=='open'?' on':''}"><div><h3>${nm(b)}</h3><p class=end-st>${msg}</p></div><div class=end-info>${b.address?`<p>${esc(b.address)}</p>`:''}<p>${brHrs(b)}</p>${b.phone?`<a href="tel:${esc(b.phone)}" dir=ltr>${esc(b.phone)}</a>`:''}</div><div class=end-acts><button class=end-btn data-click=i9 data-a="${J([b.id])}">${t('bookBranch')}</button>${b.map_url?`<a href="${esc(b.map_url)}" target=_blank rel=noopener>${t('mapLink')}</a>`:''}${wa?`<a href="https://wa.me/${esc(wa)}" target=_blank rel=noopener>${t('whatsapp')}</a>`:''}</div></article>`});
const ST=P.settings||{},sl=[[ST.insta,'Instagram'],[ST.fb,'Facebook'],[ST.wa?'https://wa.me/'+ST.wa:'','WhatsApp']].filter(x=>x[0]);
const fsc=document.getElementById('fsoc');
if(fsc)fsc.innerHTML=O(sl,([u,n])=>`<a href="${esc(u)}" target=_blank rel=noopener>${n}</a>`);
heroStatus();
if(!bv.hidden)wiz()}

/* ---------------- booking flow: 4 steps (service+branch, date+time, details, review) ---------------- */
const MAXSV=4,NSTEP=4;
function book(id){W={services:[id].filter(Boolean),branch:(P.branches[0]||{}).id,date:'',time:'',name:'',phone:'',cref:crypto.randomUUID(),busy:0,slots:null,loading:0,more:false,mode:'chain',per:{},act:0,done:{},crefs:{},fm:''};S=1;bv.querySelector('.bk').classList.remove('one');show('b');wiz()}
const br0=()=>P.branches.find(x=>x.id==W.branch)||{};
const selSv=()=>{const sl=P.services.filter(bookable);return W.services.map(id=>sl.find(x=>x.id==id)).filter(Boolean)};
const svTot=sel=>sel.reduce((a,x)=>a+(+x.price||0),0),svDur=sel=>sel.reduce((a,x)=>a+(+x.mins||30),0);
const dm=m=>{const h=Math.floor(m/60),n=m%60;return L=='ar'?(h?h+' '+(h==1?'ساعة':h==2?'ساعتين':'ساعات'):'')+(h&&n?' و':'')+(n?n+' دقيقة':''):(h?h+'h ':'')+(n?n+'m':'')};
/* every bookable service, grouped by category, as tappable rows (tap = add / remove) */
const spn=s=>{const n=nm(s),i=n.indexOf(' — ');return i>0?`<em class=sg>${n.slice(0,i)}</em>${n.slice(i+3)}`:n};
const svPicker=sel=>{const sl=P.services.filter(bookable),full=sel.length>=MAXSV,cl=catList(),keys=[...cl.map(c=>c.key),...[...new Set(sl.map(s=>s.cat))].filter(k=>!cl.some(c=>c.key==k))];
return keys.map(k=>{const rows=sl.filter(s=>s.cat==k);if(!rows.length)return '';const c=cl.find(x=>x.key==k);return `<span class=blk>${esc(c?cn(c):t(k))}</span>`+O(rows,s=>{const on=W.services.includes(s.id);return `<button type=button class=svo aria-pressed="${on}" ${!on&&full?'disabled':''} data-click=svTog data-a="${J([s.id])}"><span class=chk>${I('check')}</span><span class=sn><b>${spn(s)}</b><small>${s.mins||30} ${t('min')}</small></span><span class=pp>${money(s.price||0)}</span></button>`})}).join('')+(full?`<p class=hint>${t('maxSv')}</p>`:'')};
const svSelected=sel=>sel.length?`<div class=svl>${O(sel,x=>`<div class=svi><span><b>${nm(x)}</b><small>${x.mins||30} ${t('min')} · ${money(x.price||0)}</small></span>${mvBtns(sel,sel.indexOf(x))}<button type=button class=lnk aria-label="${t('del')}" data-click=sRm data-a="${J([x.id])}">${I('x')}</button></div>`)}${sel.length>1?`<p class=svt><b>${t('total')}: ${money(svTot(sel))}</b> · ${svDur(sel)} ${t('min')}</p><small class=hint>${t('chainNote')}</small>`:''}</div>`:'';
/* services run one after another (each starts on the next 30-min mark after the previous ends): rows = [{x,s0,e0}] */
const chainRows=(sel,start)=>{let tt=mm0(start);return sel.map(x=>{const s0=Math.ceil(tt/30)*30;tt=s0+(+x.mins||30);return{x,s0,e0:tt}})};
/* ---- separate times: each service gets its own day + time (W.mode=='split'); the active service lives in W.date/W.time/W.slots and is copied to W.per[id] on every render ---- */
const isSplit=()=>W.mode=='split'&&W.services.length>1;
const stash=()=>{if(isSplit()&&W.act)W.per[W.act]={date:W.date,time:W.time,slots:W.slots,why:W.why}};
const sk=()=>isSplit()?String(W.act):W.services.join(',');
const pl1=sel=>sel.map(x=>{const p=W.per[x.id]||{},s0=mm0(p.time||'0:0');return{x,date:p.date||'',s0,e0:s0+(+x.mins||30),ok:!!(p.date&&p.time)}});
const rowsOf=sel=>isSplit()?pl1(sel):chainRows(sel,W.time).map(r=>({...r,date:W.date,ok:1}));
const splitMiss=sel=>{const r=pl1(sel).find(r=>!r.ok&&!W.done[r.x.id]);return r?r.x.id:0};
const splitClash=sel=>{const a=pl1(sel);for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)if(a[i].date==a[j].date&&a[i].s0<a[j].e0&&a[j].s0<a[i].e0)return[a[i].x.id,a[j].x.id];return null};
const splitErr=()=>{const sel=selSv();return splitMiss(sel)?'needAll':splitClash(sel)?'splitOverlap':''};
const hasDone=()=>Object.keys(W.done).length>0;
const svChg=()=>{if(!hasDone()){W.mode='chain';W.per={};W.act=0}else{W.per=Object.fromEntries(Object.entries(W.per).filter(([k])=>W.services.includes(+k)));if(!W.services.includes(W.act)||W.done[W.act])W.act=W.services.find(id=>!W.done[id])||0}};
/* up/down buttons for one service (only when there are 2+ services) */
const mvBtns=(sel,i)=>sel.length>1&&!isSplit()?`<span class=mvb><button type=button class="mv up" aria-label="${t('moveUp')}" ${i==0?'disabled':''} data-click=svMv data-a="${J([sel[i].id,-1])}">${I('arrow-left')}</button><button type=button class="mv dn" aria-label="${t('moveDown')}" ${i==sel.length-1?'disabled':''} data-click=svMv data-a="${J([sel[i].id,1])}">${I('arrow-left')}</button></span>`:'';
/* the order list: every service with its own time (when a start time is chosen) and the arrows to re-order */
const ordHtml=sel=>{if(sel.length<2||!W.time)return '';const rw=chainRows(sel,W.time);return `<div class=ord><span class=blk>${t('ordTtl')}</span><p class=hint>${t('ordHint')}</p><ol class=ordl>${O(rw,(r,i)=>`<li class=svi><span class=on>${i+1}</span><span class=sn><b>${nm(r.x)}</b><small>${tf(hm(r.s0))} → ${tf(hm(r.e0))} · ${r.x.mins||30} ${t('min')}</small></span>${mvBtns(sel,i)}</li>`)}</ol><p id=mve class=ferr role=alert aria-live=polite></p></div>`};
/* day strip: next 14 days; the branch's weekly day off is greyed out */
const dayStrip=()=>{const br=br0(),n=Math.min(+((P.settings||{}).maxdays)||60,14);return `<div class=days role=group aria-label="${t('date')}">${Array.from({length:n},(_,i)=>{const d=cairoDay(i),o=dObj(d),off=isOff(br,d),cap=i==0?t('today'):i==1?t('tomorrow'):off?t('off'):'';return `<button type=button class=dy aria-pressed="${d==W.date}" ${off?'disabled':''} data-click=pickDay data-a="${J([d])}"><small>${o.toLocaleDateString(loc(),{weekday:'short',timeZone:'UTC'})}</small><b>${o.getUTCDate()}</b><em>${cap||(o.getUTCDate()==1||i==0?o.toLocaleDateString(loc(),{month:'short',timeZone:'UTC'}):'')}</em></button>`}).join('')}</div>`};
const slotBtn=x=>`<button aria-pressed="${x.t==W.time}" class="btn ${x.t==W.time?'':'s'} ${x.free<=0?'full':''}" ${x.free<=0?'disabled aria-label="'+tf(x.t)+' '+t('slotFull')+'"':''} data-click=i13 data-a="${J([x.t])}">${x.free<=0?I('lock'):''}<b>${tf(x.t)}</b>${x.free>0&&x.cap>1&&x.left<x.cap?`<small>${t('slotLeft')} ${x.left}</small>`:''}</button>`;
const slotsHtml=()=>{if(!W.date)return `<p class=slg>${I('calendar-days')} <span>${t('sub2')}</span></p>`;if(W.loading||W.slots==null)return `<div class=slots>${'<div class=skl2></div>'.repeat(8)}</div>`;
const a=W.slots||[];if(!a.length||a.every(x=>x.free<=0))return `<div class=nos role=status><p>${I('calendar-days')} ${whyT(W.why||(a.length?'full':''))}${W.svc?': '+W.svc.map(nm).join('، '):''}</p></div>`;
const gr=[[t('morning'),x=>mm0(x.t)<720],[t('afternoon'),x=>mm0(x.t)>=720&&mm0(x.t)<1020],[t('evening'),x=>mm0(x.t)>=1020]];
return gr.map(([lb,f])=>{const r=a.filter(f);return r.length?`<div class=tgrp>${lb}</div><div class=slots>${O(r,slotBtn)}</div>`:''}).join('')+(a.some(x=>x.free<=0)?`<p class=slg>${I('lock')} <span>${t('slotLegend')}</span></p>`:'')};
const dayPick=()=>`${dayStrip()}<div class=dpick><label for=wd>${t('otherDate')}</label><input id=wd type=date value="${esc(W.date)}" min="${cairoDay()}" max="${cairoDay((P.settings||{}).maxdays||60)}" data-change=i12></div>`;
const modeBar=sel=>sel.length<2||hasDone()?'':`<div class=mdb role=group aria-label="${t('modeHint')}"><button type=button aria-pressed="${!isSplit()}" data-click=setMode data-a="${J(['chain'])}">${t('modeSame')}</button><button type=button aria-pressed="${isSplit()}" data-click=setMode data-a="${J(['split'])}">${t('modeSplit')}</button></div>${isSplit()?'':`<p class=hint style="margin:-.4rem 0 1rem">${t('modeHint')}</p>`}`;
const splitHtml=sel=>`<ol class=pcs>${O(sel,(x,i)=>{const p=W.per[x.id]||{},dn=W.done[x.id],on=x.id==W.act&&!dn,ok=p.date&&p.time,e=ok?tf(hm(mm0(p.time)+(+x.mins||30))):'';return `<li class="pc${on?' on':''}${dn?' dn':''}"><button type=button class=pch ${dn?'disabled':''} aria-expanded="${on}" data-click=pickSv data-a="${J([x.id])}"><span class=spn>${dn||ok?I('check'):i+1}</span><span class=sn><b>${nm(x)}</b><small>${dn?t('booked1')+' · '+longDate(p.date)+' · '+tf(p.time):ok?longDate(p.date)+' · '+tf(p.time)+' → '+e:t('pickWhen')}</small></span></button>${on?`<div class=pcb>${dayPick()}${slotsHtml()}</div>`:''}</li>`})}</ol><p id=mve class=ferr role=alert aria-live=polite></p>`;
const recap=()=>{const sel=selSv();return `<p class=hint style="margin:-.6rem 0 1rem">${esc(sel.map(x=>nm(x).replace(/<[^>]*>/g,'')).join(' + '))} · ${nm(br0())}</p>`};
const edLn=(n,k)=>`<button type=button class=lnk data-click=stepTo data-a="${J([n])}">${t(k||'edit')}</button>`;
function sideHtml(){const sel=selSv(),br=br0(),sp=isSplit();const ln=(a,b,c)=>`<div class="ln${c||''}"><span>${a}</span><span>${b}</span></div>`;
return `<h3>${I('calendar-days')} ${t('yourBooking')}</h3>`+(sel.length?O(sel,x=>{const p=sp?(W.per[x.id]||{}):null,sub=p&&p.date?`<small>${longDate(p.date)}${p.time?' · '+tf(p.time):''}</small>`:'';return ln(nm(x)+sub,money(x.price||0),' sv')}):`<p class=emp>${t('noSvcYet').split('.')[0]}</p>`)+(br.id?ln(t('branch'),nm(br)):'')+(!sp&&W.date?ln(t('date'),longDate(W.date)):'')+(!sp&&W.time?ln(t('time'),tf(W.time)):'')+(sel.length?`<div class=big2><span>${t('total')}</span><b>${money(svTot(sel))}</b></div><p class=hint style="margin-top:.2rem">${t('dur')}: ${dm(svDur(sel))}</p>`:'')+`<p class=contact>${t('confirmNote')}</p>`}
function wiz(){stash();const sel=selSv(),br=br0(),tot=svTot(sel),dur=svDur(sel);
const dsc0=wz.querySelector('.days'),dsl=dsc0?dsc0.scrollLeft:0;
const body=[
()=>`<span class=blk style="margin-top:0">${t('branch')}</span><div class=brs>${O(P.branches,b=>`<label class=brc><input type=radio name=wbr value=${b.id} ${b.id==W.branch?'checked':''} data-change=i11><b>${nm(b)}</b><small>${esc(b.address||'')}</small><small>${brHrs(b)}</small></label>`)}</div><span class=blk>${t('selSvcs')}</span>${sel.length?svSelected(sel):`<p class=nsv>${I('scissors')} ${t('noSvcYet')}</p>`}${sel.length?`<button type=button class="btn s sm" data-click=moreT aria-expanded="${!!W.more}">${I(W.more?'x':'plus')} ${t('addSvc')}</button>${W.more?`<div style="margin-top:.8rem">${svPicker(sel)}</div>`:''}`:`<div style="margin-top:.8rem">${svPicker(sel)}</div>`}`,
()=>`${recap()}${modeBar(sel)}${isSplit()?splitHtml(sel):`${dayPick()}${slotsHtml()}${ordHtml(sel)}`}`,
()=>`${recap()}<label for=wn>${t('fName')}</label><input id=wn autocomplete=name value="${esc(W.name)}" data-input=i14 data-change=vN aria-describedby=wne><span class=ferr id=wne role=alert></span><label for=wp>${t('fPhone')}</label><input id=wp type=tel dir=ltr inputmode=tel autocomplete=tel value="${esc(W.phone)}" data-input=i15 data-change=vP aria-describedby=wpe><span class=ferr id=wpe role=alert></span><p class=hint style="margin:-.7rem 0 1rem">${t('phoneHint')}</p><label class=cons><input type=checkbox ${W.consent?'checked':''} data-change=i16> <span>${t('consent')} <a href=/privacy.html target=_blank rel=noopener>${t('privacy')}</a></span></label>`,
()=>{const rw=rowsOf(sel),rows=rw.map((r,i)=>`<div class=sr1>${I('scissors')}<div><b>${nm(r.x)}</b><small>${isSplit()?longDate(r.date)+' · ':''}${tf(hm(r.s0))} → ${tf(hm(r.e0))} · ${r.x.mins||30} ${t('min')}</small></div><span class=num>${money(r.x.price||0)}</span>${mvBtns(sel,i)}${isSplit()?edLn(2):''}</div>`).join('');
return `<div class=sum>${rows}<div class=sr1>${I('store')}<div>${nm(br)}<small>${esc(br.address||'')}</small></div>${edLn(1)}</div>${isSplit()?'':`<div class=sr1>${I('calendar-days')}<div>${longDate(W.date)}<small>${tf(W.time)}</small></div>${edLn(2)}</div>`}<div class=sr1>${I('user')}<div>${esc(W.name)}<small dir=ltr style=\"text-align:start\">${esc(W.phone)}</small></div>${edLn(3)}</div><div class=\"sr1 tot\"><span>${t('total')} · ${dm(dur)}</span><b class=num>${money(tot)}</b></div></div>${sel.length>1&&!isSplit()?`<p class=hint style=\"margin:.6rem 0 0\">${t('ordHint')}</p><p id=mve class=ferr role=alert aria-live=polite></p>`:''}<div class=sumnote>${I('bell')}<span>${t('confirmNote')}</span></div><div class=rvact><button type=button class=\"btn go\" data-click=i18>${I('check')} ${t('confirmBooking')}</button><button type=button class=\"btn s\" data-click=chTime>${I('calendar-days')} ${t('changeTime')}</button></div>`}][S-1]();
const st=['stp1','stp2','stp3','stp4'];
wz.innerHTML=`<div class=wz-top><button class=lnk data-click=i1>${I('arrow-right','fl')} ${t('cServ')}</button><span class=cap>${t('wzStep').replace('{n}',S).replace('{m}',NSTEP)}</span></div><ol class=steps>${O(st,(k,i)=>`<li class="${i+1<S?'dn':i+1==S?'cu':''}" ${i+1==S?'aria-current=step':''}>${i+1<S?`<button type=button class=sl data-click=stepTo data-a="${J([i+1])}">${I('check')} ${t(k)}</button>`:`<span class=sl>${t(k)}</span>`}</li>`)}</ol><h2 class=stt tabindex=-1>${t('ttl'+S)}</h2><p class=sts>${t('sub'+S)}</p><div class=wz-body>${body}</div><p id=fe role=alert aria-live=polite>${esc(W.fm||'')}</p><div class=nv><div class=nvs>${sel.length?`<b>${money(tot)}</b><small>${dm(dur)}</small>`:''}</div><button class="btn s" data-click=i17 aria-label="${t('back')}" ${S==1?'hidden':''}>${I('arrow-right','fl')}</button><button class="btn go" data-click=i18 ${S==NSTEP?'hidden':''}>${t('next')} ${I('arrow-left','fl')}</button></div>`;
sa.innerHTML=sideHtml();const d2=wz.querySelector('.days');if(d2)d2.scrollLeft=dsl}
const hm0=hm;
/* same rule as the server's normPhone: Egyptian mobile (01[0125] + 8 digits, with/without 0 or +20) or an international number */
const phOK=v=>{const d=dg(v).replace(/[^\d+]/g,'').replace(/^\+/,'').replace(/^00/,'');return /^0?1[0125]\d{8}$/.test(d)||/^201[0125]\d{8}$/.test(d)||(/^\d{8,15}$/.test(d)&&!/^0/.test(d))};
/* which field is missing/wrong on the current step (empty string = fine) so the message names it instead of a generic "fill every field" */
const stepErr=()=>[W.services.length&&W.branch?'':'needSvc',isSplit()?splitErr():!W.date?'needDate':!W.time?'needTime':'',W.name.trim().length<2?'needName':!phOK(W.phone)?'needPhone':!W.consent?'needConsent':'',''][S-1];
const focusTitle=()=>{const h=wz.querySelector('.stt');h&&h.focus({preventScroll:true})};
async function go(d){W.fm='';if(d>0){const er=stepErr();if(er){if(er=='needAll'){const m=splitMiss(selSv());if(m)H.pickSv(null,[m])}else if(er=='splitOverlap'){const c=splitClash(selSv());if(c)H.pickSv(null,[c[1]])}W.fm=t(er);fe.textContent=W.fm;const f=er=='needName'?'wn':er=='needPhone'?'wp':'';if(f){const el=document.getElementById(f);el.setAttribute('aria-invalid','true');el.focus()}return}if(S==NSTEP)return send()}S=Math.max(1,Math.min(NSTEP,S+d));wiz();scrollTo(0,0);focusTitle();if(S==2&&W.date&&W.slots==null)loadSlots()}
async function loadSlots(){const d=W.date,b=W.branch,k=sk();W.loading=1;W.slots=null;wiz();let r;try{r=await api(`slots?branch=${b}&service=${k}&date=${esc(d)}&why=1`)}catch(e){r={slots:[],why:'err'}}
if(W.date!=d||W.branch!=b||sk()!=k)return;W.slots=r.slots||[];W.why=r.why||'';W.loading=0;if(!((W.slots.find(x=>x.t==W.time)||{}).free>0))W.time='';wiz()}
const slots=loadSlots;
/* .ics so the client can put the appointment in her calendar (times are Cairo time, converted to UTC) */
const cairoUtc=(d,m)=>{const[y,mo,da]=d.split('-').map(Number),want=Date.UTC(y,mo-1,da,0,m);let u=want;for(let i=0;i<2;i++){const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date(u)).map(x=>[x.type,x.value]));u+=want-Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute)}return new Date(u)};
const icsT=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
let OKD=null;
const makeIcs=o=>{const s=cairoUtc(o.date,mm0(o.time)),e=new Date(s.getTime()+o.dur*6e4),esc2=x=>String(x).replace(/[\\;,]/g,'\\$&').replace(/\n/g,'\\n');return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Eman Gamal Salon//Booking//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+o.ref+'@emangamal',`DTSTAMP:${icsT(new Date())}`,`DTSTART:${icsT(s)}`,`DTEND:${icsT(e)}`,'SUMMARY:'+esc2((L=='ar'?'صالون إيمان جمال: ':'Eman Gamal Salon: ')+o.svc),'LOCATION:'+esc2(o.where),'DESCRIPTION:'+esc2((L=='ar'?'رقم الحجز: ':'Booking ref: ')+o.ref),'END:VEVENT','END:VCALENDAR'].join('\r\n')};
const icsAll=o=>{if(!o.list)return makeIcs(o);const ev=o.list.map(e=>makeIcs({...e,where:o.where}).split('\r\n').filter(l=>!/^(BEGIN|END):VCALENDAR|^VERSION|^PRODID|^CALSCALE/.test(l)).join('\r\n'));return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Eman Gamal Salon//Booking//EN','CALSCALE:GREGORIAN',...ev,'END:VCALENDAR'].join('\r\n')};
const getTs=()=>new Promise((res,rej)=>{const k=P&&P.settings&&P.settings.ts;if(!k)return res('');const go=()=>{let d=document.getElementById('tsw');if(!d){d=document.createElement('div');d.id='tsw';d.style.cssText='position:fixed;left:0;right:0;bottom:18%;display:flex;justify-content:center;z-index:9999';document.body.appendChild(d)}d.innerHTML='';window.turnstile.render(d,{sitekey:k,appearance:'interaction-only',callback:x=>res(x),'error-callback':()=>rej(),'timeout-callback':()=>rej()})};if(window.turnstile)go();else{const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.onload=go;s.onerror=()=>rej();document.head.appendChild(s)}});
function okView(r){const sel=selSv(),refs=(r.refs||[r.ref]).join(' / '),br=br0(),wp=waPh(br.phone),ws=isSplit()?rowsOf(sel).map(r=>nm(r.x)+' '+r.date+' '+hm(r.s0)).join(L=='ar'?'، ':', '):W.date+' '+W.time,txt=L=='ar'?`أهلاً، أنا ${W.name}. حجزت موعد ${ws} في ${nm(br)}. رقم الحجز ${refs}. أرجو التأكيد.`:`Hello, I'm ${W.name}. I booked ${ws} at ${nm(br)}. Ref ${refs}. Please confirm.`;
OKD={ref:(r.refs||[r.ref])[0],date:W.date,time:W.time,dur:svDur(sel),svc:sel.map(x=>nm(x)).join(' + '),where:nm(br)+(br.address?'، '+br.address:'')};if(isSplit())OKD.list=rowsOf(sel).map((q,i)=>({ref:(r.refs||[r.ref])[i]||(r.refs||[r.ref])[0],date:q.date,time:hm(q.s0),dur:+q.x.mins||30,svc:nm(q.x)}));
bv.querySelector('.bk').classList.add('one');sa.innerHTML='';
wz.innerHTML=`<div class=okx><span class=tick>${I('check')}</span><h3>${t('okTitle')}</h3><p>${t('okSub')}</p><div class=refbox><span>${t('refNo')}</span><b dir=ltr>${esc(refs)}</b><button type=button class="btn s sm" data-click=cpRef>${t('copyRef')}</button></div><div class=sum>${rowsOf(sel).map(r=>`<div class=sr1>${I('scissors')}<div><b>${nm(r.x)}</b><small>${isSplit()?longDate(r.date)+' · ':''}${tf(hm(r.s0))} → ${tf(hm(r.e0))}</small></div></div>`).join('')}<div class=sr1>${I('store')}<div>${nm(br)}<small>${esc(br.address||'')}</small></div></div>${isSplit()?'':`<div class=sr1>${I('calendar-days')}<div>${longDate(W.date)}<small>${tf(W.time)}</small></div></div>`}</div><div class=stack>${wp?`<a class="btn wa" target=_blank rel=noopener href="https://wa.me/${esc(wp)}?text=${encodeURIComponent(txt)}">${I('message-circle')} ${t('waConfirm')}</a>`:''}<button type=button class="btn s" data-click=addCal>${I('calendar-days')} ${t('addCal')}</button><a class="btn o" href="/b?r=${encodeURIComponent(r.ref||'')}">${t('manageBk')}</a><button class="btn o" data-click=i1>${t('backHome')}</button></div></div>`;scrollTo(0,0)}
async function sendSplit(){if(W.busy)return;W.busy=1;document.querySelectorAll('.nv .btn,.rvact .btn,.mv').forEach(b=>b.disabled=true);const sel=selSv();
for(const x of sel){if(W.done[x.id])continue;const p=W.per[x.id];try{const ts=await getTs();W.done[x.id]=await api('book',{ts,branch_id:W.branch,service_id:x.id,service_ids:[x.id],date:p.date,time:p.time,name:W.name,phone:dg(W.phone),client_ref:W.crefs[x.id]||(W.crefs[x.id]=crypto.randomUUID()),consent:true})}catch(e){W.busy=0;return splitFail(x,e)}}
W.busy=0;const rf=sel.map(x=>(W.done[x.id].refs||[W.done[x.id].ref])[0]);okView({ref:rf[0],refs:rf})}
/* one service of a separate-times booking was refused: earlier ones stay booked (same client_ref = safe to retry), the customer fixes only this one */
async function splitFail(x,e){const f=e&&e.error=='bad'?e.field:'',pre=hasDone()?t('partOk')+' ':'';
const again=async m=>{S=2;W.act=x.id;const p=W.per[x.id]||{};W.date=p.date||'';W.time='';W.slots=null;W.why='';W.fm=pre+m;wiz();if(W.date)await loadSlots();fe.textContent=W.fm};
if(e&&e.error=='full')return again(t('taken'));
if(e&&e.error=='dup')return again(t('dupBk')+(e.ref?' ('+e.ref+')':''));
if(f=='slot')return again(t('badSlot'));
if(f=='service'){S=1;wiz();fe.textContent=t('badSvc');return}
if(f){S=3;wiz();fe.textContent=t(({phone:'needPhone',name:'needName',consent:'needConsent'})[f]||'badInput');return}
wiz();fe.textContent=pre+(e&&e.error=='rate'?t('busy'):e&&e.error=='bad'?t('badInput'):t('netErr'))}
async function send(){if(isSplit())return sendSplit();if(W.busy)return;W.busy=1;document.querySelectorAll('.nv .btn,.rvact .btn,.mv').forEach(b=>b.disabled=true);try{const ts=await getTs().catch(()=>{throw{error:'forbidden'}});const r=await api('book',{ts,branch_id:W.branch,service_id:W.services[0],service_ids:W.services,date:W.date,time:W.time,name:W.name,phone:dg(W.phone),client_ref:W.cref,consent:true});okView(r)}catch(e){W.busy=0;const f=e&&e.error=='bad'?e.field:'';if(e&&e.error=='full'){S=2;W.slots=null;wiz();await loadSlots();fe.textContent=t('taken')}else if(e&&e.error=='dup'){wiz();fe.textContent=t('dupBk')+(e.ref?' ('+e.ref+')':'')}else if(f=='slot'){S=2;W.slots=null;wiz();await loadSlots();fe.textContent=t('badSlot')}else if(f=='service'){S=1;wiz();fe.textContent=t('badSvc')}else if(f){S=3;wiz();fe.textContent=t(({phone:'needPhone',name:'needName',consent:'needConsent'})[f]||'badInput')}else{wiz();fe.textContent=e&&e.error=='rate'?t('busy'):e&&e.error=='bad'?t('badInput'):t('netErr')}}}
const links=[...document.querySelectorAll('.lk a')];
const spy=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)links.forEach(a=>a.classList.toggle('on',a.hash=='#'+e.target.id))}),{rootMargin:'-45% 0px -50% 0px'});
['home','services','about','reviews','contact'].forEach(id=>{const e=document.getElementById(id);e&&spy.observe(e)});
/* mobile booking bar: appears once the hero is out of view */
(()=>{const f=document.getElementById('fab'),h=document.getElementById('home');if(!f||!h||!window.IntersectionObserver)return;new IntersectionObserver(es=>es.forEach(e=>f.classList.toggle('on',!e.isIntersecting&&!hv.hidden)),{threshold:.05}).observe(h)})();
const seo=d=>{try{const o=location.origin,s=d.settings||{},same=[s.insta,s.fb].filter(Boolean),dn=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],hm=m=>String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const cl=document.createElement('link');cl.rel='canonical';cl.href=o+'/';document.head.appendChild(cl);
const g=(d.branches||[]).filter(b=>b.phone||b.address).map(b=>{const x={'@context':'https://schema.org','@type':'BeautySalon',name:'Eman Gamal Beauty Salon - '+(b.name_en||b.name_ar),url:o+'/',image:o+'/img/hero-wide.jpg',logo:o+'/icon-512.png',areaServed:'Damietta, Egypt'};
if(b.phone)x.telephone=b.phone;if(b.address)x.address={'@type':'PostalAddress',streetAddress:b.address,addressCountry:'EG'};if(b.map_url)x.hasMap=b.map_url;if(same.length)x.sameAs=same;
x.openingHoursSpecification=[{'@type':'OpeningHoursSpecification',dayOfWeek:dn.filter((_,i)=>i!=b.off_day),opens:hm(b.open_min??600),closes:hm(b.close_min??1320)}];return x});
if(g.length){const e=document.createElement('script');e.type='application/ld+json';e.textContent=JSON.stringify(g).replace(/</g,'\\u003c');document.head.appendChild(e)}}catch(e){}};
let SKEW=0,exBusy=0;const loadP=()=>api('public').then(d=>{P=d;SKEW=(d.now||Date.now())-Date.now();applyLang();seo(d)}).catch(()=>{const g=document.getElementById('g');if(g)g.innerHTML=`<div class=er><p>${t('loadFail')}</p><button class="btn sm" data-click=retryLoad>${t('retry')}</button></div>`});H.retryLoad=function(){const g=document.getElementById('g');if(g)g.innerHTML='<div class=sk></div><div class=sk></div><div class=sk></div><div class=sk></div>';loadP()};(()=>{try{const e=document.getElementById('pd');if(e&&e.textContent.trim()){P=JSON.parse(e.textContent);e.remove();applyLang();seo(P);return}}catch(x){}loadP()})();


/* Event handlers (CSP: no inline handlers). Dispatched by the delegation block in app.js via data-click / data-change / data-input / data-keydown. */
H.i1=function(event,A){show('h')};/* onclick */
H.i2=function(event,A){setLang()};/* onclick */
H.i3=function(event,A){const o=document.querySelector('header.nav').classList.toggle('open');this.setAttribute('aria-expanded',o)};/* onclick: mobile menu */
document.addEventListener('keydown',e=>{if(e.key=='Escape')closeNav()});/* onclick */
H.i4=function(event,A){closeNav();document.getElementById('services').scrollIntoView();q.focus({preventScroll:true})};/* onclick: jump to the search box */
H.i5=function(event,A){book()};/* onclick */
H.i6=function(event,A){Q=this.value;render()};/* oninput */
H.i7=function(event,A){cat=A[0];if(A[1]){Q='';q.value=''}render()};/* onclick */
H.i8=function(event,A){book(A[0])};/* onclick */
H.i9=function(event,A){book();W.branch=A[0];wiz()};/* onclick */
H.svTog=function(event,A){if(W.done[A[0]])return;const id=A[0],i=W.services.indexOf(id);if(i>=0)W.services.splice(i,1);else if(W.services.length<MAXSV)W.services.push(id);W.time='';W.slots=null;if(!W.services.length)W.more=false;svChg();wiz()};/* tap a service row: add / remove */
H.moreT=function(event,A){W.more=!W.more;wiz()};
H.sRm=function(event,A){if(W.done[A[0]])return;W.services=W.services.filter(x=>x!=A[0]);W.time='';W.slots=null;svChg();wiz()};
H.i11=function(event,A){if(hasDone()){wiz();return}W.branch=+this.value;W.time='';W.slots=null;W.per={};if(isOff(br0(),W.date))W.date='';wiz()};/* onchange: branch radio */
H.i12=function(event,A){W.fm='';W.date=this.value;W.time='';W.slots=null;if(W.date)loadSlots();else wiz()};/* onchange: other date */
H.pickDay=function(event,A){W.fm='';W.date=A[0];W.time='';W.slots=null;loadSlots()};
H.i13=function(event,A){W.time=A[0];W.fm='';fe.textContent='';wiz()};/* onclick */
H.i14=function(event,A){W.name=this.value;this.removeAttribute('aria-invalid')};/* oninput */
H.i15=function(event,A){W.phone=this.value;this.removeAttribute('aria-invalid')};/* oninput */
H.i16=function(event,A){W.consent=this.checked};/* onchange */
H.vN=function(){const bad=this.value.trim().length<2;this.setAttribute('aria-invalid',bad);document.getElementById('wne').textContent=bad&&this.value?t('needName'):''};/* name checked when the field is left */
H.vP=function(){const bad=!phOK(this.value);this.setAttribute('aria-invalid',bad);document.getElementById('wpe').textContent=bad&&this.value?t('needPhone'):''};
H.i17=function(event,A){go(-1)};/* onclick */
H.i18=function(event,A){go(1)};/* onclick */
/* re-order services. With a start time already chosen the new order is only accepted if the salon is free at that time in that order (asked from the server); otherwise nothing changes */
H.svMv=async function(event,A){if(W.mvBusy||W.busy)return;const id=A[0],d=A[1],a=W.services.slice(),i=a.indexOf(id),j=i+d;if(i<0||j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];
const msg=k=>{const e=document.getElementById('mve');if(e)e.textContent=k?t(k):'';if(k&&!e)fe.textContent=t(k)};
if(!W.date||!W.time){W.services=a;W.slots=null;wiz();if(S==2&&W.date)loadSlots();return}
W.mvBusy=1;msg('');let r=null;try{r=await api(`slots?branch=${W.branch}&service=${a.join(',')}&date=${esc(W.date)}&why=1`)}catch(e){}W.mvBusy=0;
if(!r){msg('netErr');return}
const sl=r.slots||[];if(!((sl.find(x=>x.t==W.time)||{}).free>0)){msg('ordBusy');return}
W.services=a;W.slots=sl;W.why=r.why||'';wiz();msg('')};
/* "change booking time": back to the day/time step (the chosen order is kept) */
H.chTime=function(){S=2;if(!isSplit())W.time='';wiz();scrollTo(0,0);focusTitle();if(W.date&&(!isSplit()||W.slots==null))loadSlots()};
/* "each service on its own time" on/off. Switching clears the times chosen so far. */
H.setMode=function(event,A){if(A[0]==W.mode||W.busy||hasDone())return;W.mode=A[0];W.per={};W.time='';W.slots=null;W.why='';W.fm='';W.act=A[0]=='split'?W.services[0]:0;if(W.date)loadSlots();else wiz()};
/* open one service card (separate-times mode) */
H.pickSv=function(event,A){const id=A[0];if(W.done[id]||!isSplit())return;stash();W.act=id;const p=W.per[id]||{};W.date=p.date||W.date||'';W.time=p.time||'';W.slots=p.slots||null;W.why=p.why||'';W.fm='';fe.textContent='';if(W.date&&W.slots==null)loadSlots();else wiz()};
H.stepTo=function(event,A){if(A[0]<S){S=A[0];wiz();scrollTo(0,0);focusTitle();if(S==2&&W.date&&W.slots==null)loadSlots()}};
H.cpRef=function(){const v=OKD?OKD.ref:'';const done=()=>{const b=this;const o=b.textContent;b.textContent=t('copied');setTimeout(()=>b.textContent=o,1500)};(navigator.clipboard?navigator.clipboard.writeText(v).then(done,()=>{}):Promise.reject()).catch(()=>{})};
H.addCal=function(){if(!OKD)return;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([icsAll(OKD)],{type:'text/calendar;charset=utf-8'}));a.download='eman-gamal-booking.ics';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)};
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

/* transparent header: becomes solid once the page is scrolled a little (CSS in menu.css) */
(()=>{const n=document.querySelector('header.nav');if(!n)return;let on=null;const f=()=>{const v=scrollY>24;if(v!==on){on=v;n.classList.toggle('stuck',v)}};f();addEventListener('scroll',f,{passive:true})})();

/* discount timers: tick every second; when one runs out, reload the list so the normal price comes back */
setInterval(()=>{let ex=0;document.querySelectorAll('.tmr[data-until]').forEach(e=>{const d=+e.dataset.until-(Date.now()+SKEW);if(d<=0){ex=1;e.textContent=''}else e.textContent=fmtLeft(d)});if(ex&&!exBusy){exBusy=1;loadP().finally(()=>setTimeout(()=>{exBusy=0},5000))}},1000);
