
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

if(window.IntersectionObserver)document.documentElement.classList.add('js');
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
const card=(s,ix)=>{const st=s.stages||[],ph=src(s)?`<img ${ix<8?'fetchpriority=high decoding=async':'loading=lazy decoding=async'} alt="${nm(s)}" src="${esc(src(s))}">`:I(ci(s.cat),'big');
if(!st.length)return `<article class=sc><div class=ph>${ph}</div><div class=bd><h4>${nm(s)}</h4>${s.mins?`<p class=mt>${I('clock')} ${s.mins} ${t('min')}</p>`:''}<div class=buy><span class=price>${money(s.price)}</span><button class="btn sm" data-click=i8 data-a="${J([s.id])}">${t('bookNow')}</button></div></div></article>`;
const mn=Math.min(...st.map(x=>x.price));
return `<article class=sc><div class=ph>${ph}</div><div class=bd><h4>${nm(s)}</h4><p class=mt>${I('tag')} <span><small class=from>${t('startsFrom')}</small> <b>${money(mn)}</b></span></p><details class=stg><summary class="btn sm s">${t('chooseStage')} (${st.length})</summary><ul>${O(st,x=>`<li><span><b>${nm(x)}</b><small>${x.mins?x.mins+' '+t('min')+' · ':''}${money(x.price)}</small></span><button class="btn sm" data-click=i8 data-a="${J([x.id])}">${t('bookNow')}</button></li>`)}</ul></details></div></article>`};
const show=v=>{document.querySelector('header.nav').classList.remove('open');document.body.classList.remove('menuopen');hv.hidden=v!='h';bv.hidden=v!='b';const f=document.getElementById('fab');if(f&&v!='h')f.classList.remove('on');if(v=='b')scrollTo(0,0);navSolid()};
/* "open now" line in the hero: first branch that is open, else when the next one opens */
const heroStatus=()=>{const e=document.getElementById('ho');if(!e||!P.branches.length)return;const sts=P.branches.map(b=>[b,brState(b)]),o=sts.find(x=>x[1].k=='open'),nx=sts.find(x=>x[1].k=='soon')||sts.find(x=>x[1].k=='closed');
if(!o&&!nx){e.hidden=true;return}e.hidden=false;e.classList.toggle('on',!!o);e.lastElementChild.textContent=o?t('heroOpen').replace('{b}',nm(o[0])).replace('{t}',fh(o[1].m)):t('heroClosed').replace('{t}',fh(nx[1].m))};
const ostat=b=>{const s=brState(b);return s.k=='open'?`<span class="ostat on">${t('open_now')}</span>`:s.k=='off'?`<span class=ostat>${t('closedToday')}</span>`:`<span class=ostat>${t('closed_now')}</span>`};

/* ---- header: transparent over the hero, solid once scrolled / on the booking pages ---- */
const navEl=document.getElementById('nav');
const navSolid=()=>navEl.classList.toggle('solid',scrollY>40||!bv.hidden||navEl.classList.contains('open'));
addEventListener('scroll',navSolid,{passive:true});
(()=>{const h=document.getElementById('home');if(!h||matchMedia('(prefers-reduced-motion:reduce)').matches)return;let q=0;addEventListener('scroll',()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;if(scrollY<900)h.style.setProperty('--py',Math.round(scrollY*.16)+'px')})},{passive:true})})();
const stTxt=b=>{const s=brState(b);return s.k=='open'?t('openUntil').replace('{t}',fh(s.m)):s.k=='off'?t('closedToday'):s.k=='soon'?t('opensAt').replace('{t}',fh(s.m)):t('closed_now')};
const bq=b=>{const w=waPh(b.phone);return `<div class="hb1 ${brState(b).k=='open'?'on':''}"><div><b>${nm(b)}</b><small><i></i>${stTxt(b)}</small></div>${b.phone?`<a class=ib href="tel:${esc(b.phone)}" aria-label="${t('call')}">${I('phone')}</a>`:''}${w?`<a class=ib target=_blank rel=noopener href="https://wa.me/${esc(w)}" aria-label="${t('whatsapp')}">${I('message-circle')}</a>`:''}${b.map_url?`<a class=ib target=_blank rel=noopener href="${esc(b.map_url)}" aria-label="${t('mapLink')}">${I('map-pin')}</a>`:''}</div>`};
const navBits=()=>{const tops=P.services.filter(isTop),cl=catList().filter(c=>tops.some(s=>s.cat==c.key));
mega.innerHTML=O(cl,c=>{const r=tops.filter(s=>s.cat==c.key),im=r.find(s=>src(s)),mn=Math.min(...r.map(s=>s.stages&&s.stages.length?Math.min(...s.stages.map(x=>x.price)):+s.price||0));return `<button type=button class=mi data-click=catGo data-a="${J([c.key])}"><div class=ph>${im?`<img loading=lazy alt="" src="${esc(src(im))}">`:I(ci(c.key),'big')}</div><div><b>${esc(cn(c))}</b><small>${t('startsFrom')} ${money(mn)}</small></div></button>`});
arch.innerHTML=O(cl,c=>{const r=tops.filter(s=>s.cat==c.key),im=r.find(s=>src(s)),mn=Math.min(...r.map(s=>s.stages&&s.stages.length?Math.min(...s.stages.map(x=>x.price)):+s.price||0));return `<button type=button class=arc data-click=catGo data-a="${J([c.key])}">${im?`<img loading=lazy decoding=async alt="" src="${esc(src(im))}">`:`<span class=aic>${I(ci(c.key),'big')}</span>`}<span class=al><b>${esc(cn(c))}</b><small>${t('startsFrom')} ${money(mn)}</small></span></button>`});
const fbr=document.getElementById('fbr');fbr.innerHTML=O(P.branches,b=>`<div class=fbi><b>${nm(b)}</b>${b.address?`<span>${esc(b.address)}</span>`:''}<span>${brHrs(b)}</span>${b.phone?`<a href="tel:${esc(b.phone)}" dir=ltr>${esc(b.phone)}</a>`:''}</div>`);
hs.innerHTML=O(P.branches,bq);mmx.innerHTML=O(P.branches,bq);
const b0=P.branches.find(b=>b.phone),w0=b0&&waPh((P.settings&&P.settings.wa)||b0.phone);
const nw=document.getElementById('nwa'),nt=document.getElementById('ntel');nw.hidden=!w0;if(w0)nw.href='https://wa.me/'+w0;nt.hidden=!b0;if(b0)nt.href='tel:'+b0.phone};
/* quiet reveal on scroll (only if IntersectionObserver exists; respects reduced motion via the global rule) */
const rvIO=window.IntersectionObserver?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');rvIO.unobserve(e.target)}}),{rootMargin:'0px 0px -6% 0px'}):null;
const reveal=()=>{if(!rvIO)return;document.querySelectorAll('.sc:not(.rvi),.rc:not(.rvi),.cc:not(.rvi),.sh:not(.rvi),.arc:not(.rvi),.ab .im:not(.rvi),.ft>div:not(.rvi)').forEach((e,i)=>{e.classList.add('rvi');e.style.setProperty('--i',i%6);rvIO.observe(e)})};
function render(){q.placeholder=t('searchPh');document.querySelectorAll('.lb2').forEach(e=>e.textContent=L=='ar'?'EN':'عربي');const used=new Set(P.services.filter(isTop).map(s=>s.cat)),cl=catList().filter(c=>used.has(c.key));if(cat&&!used.has(cat))cat='';
cats.innerHTML=O([{key:'all'},...cl],c=>`<button aria-pressed="${c.key==(cat||'all')}" class="${c.key==(cat||'all')?'on':''}" data-click=i7 data-a="${J([c.key=='all'?'':c.key])}">${I(c.key=='all'?'layout-grid':ci(c.key))}<span>${c.key=='all'?t('all'):esc(cn(c))}</span></button>`);
const list=P.services.filter(s=>isTop(s)&&(!cat||s.cat==cat)&&(!Q||hit(s,Q.trim().toLowerCase())));
if(list.length)g.innerHTML=O(list,card);else if(P.services.length)g.innerHTML=`<div class=er><p>${t('noRes')}</p><button class="btn sm s" data-click=i7 data-a="${J(['',1])}">${t('clrSearch')}</button></div>`;
ft.innerHTML=O(FT,([i,a,b])=>`<div>${I(i)}<b>${t(a)}</b><small>${t(b)}</small></div>`);
if(!RV.length){document.getElementById('reviews')&&document.getElementById('reviews').remove();document.querySelectorAll('a[href="#reviews"]').forEach(e=>e.remove())}else rv.innerHTML=O(RV,r=>`<div class=rc><span class=q>${I('quote','big')}</span><p>${L=='ar'?r.a:r.e}</p><div class=stars>${I('star').repeat(5)}</div><div><b>${r.n}</b><small>${r.s}</small></div></div>`);
cg.innerHTML=O(P.branches,b=>`<div class=cc><h4><span>${nm(b)}</span>${ostat(b)}</h4>${b.address?`<p>${I('map-pin')} ${esc(b.address)}</p>`:''}${b.phone?`<p>${I('phone')} <span dir=ltr>${esc(b.phone)}</span></p>`:''}<p>${I('clock')} ${brHrs(b)}</p><div class=row2><button class="btn sm" data-click=i9 data-a="${J([b.id])}">${t('bookBranch')}</button>${b.map_url?`<a class="btn sm o" href="${esc(b.map_url)}" target=_blank rel=noopener>${I('map-pin')} ${t('mapLink')}</a>`:''}${b.phone?`<a class="btn sm o" href="https://wa.me/${esc(b.phone.replace(/\D/g,'').replace(/^0/,'20'))}" target=_blank rel=noopener>${I('message-circle')} ${t('whatsapp')}</a><a class="btn sm o" href="tel:${esc(b.phone)}">${I('phone')} ${t('call')}</a>`:''}</div></div>`);
const ST=P.settings||{},sl=[[ST.insta,'Instagram'],[ST.fb,'Facebook'],[ST.wa?'https://wa.me/'+ST.wa:'','WhatsApp']].filter(x=>x[0]);soc.innerHTML=sl.length?`<h4>${t('social')}</h4><div class=row2>`+O(sl,([u,n])=>`<a class="btn sm o" href="${esc(u)}" target=_blank rel=noopener>${n}</a>`)+'</div>':'';
document.getElementById('fsoc').innerHTML=O(sl,([u,n])=>`<a class="btn sm o" href="${esc(u)}" target=_blank rel=noopener>${n}</a>`);heroStatus();navBits();reveal();navSolid();
if(!bv.hidden)wiz()}

/* ---------------- booking flow: 4 steps (service+branch, date+time, details, review) ---------------- */
const MAXSV=4,NSTEP=4;
function book(id){W={services:[id].filter(Boolean),branch:(P.branches[0]||{}).id,date:'',time:'',name:'',phone:'',cref:crypto.randomUUID(),busy:0,slots:null,loading:0,more:false,avail:{},tried:false,auto:false};S=1;bv.querySelector('.bk').classList.remove('one');show('b');wiz()}
const br0=()=>P.branches.find(x=>x.id==W.branch)||{};
const selSv=()=>{const sl=P.services.filter(bookable);return W.services.map(id=>sl.find(x=>x.id==id)).filter(Boolean)};
const svTot=sel=>sel.reduce((a,x)=>a+(+x.price||0),0),svDur=sel=>sel.reduce((a,x)=>a+(+x.mins||30),0);
const dm=m=>{const h=Math.floor(m/60),n=m%60;return L=='ar'?(h?h+' '+(h==1?'ساعة':h==2?'ساعتين':'ساعات'):'')+(h&&n?' و':'')+(n?n+' دقيقة':''):(h?h+'h ':'')+(n?n+'m':'')};
/* every bookable service, grouped by category, as tappable rows (tap = add / remove) */
const svPicker=sel=>{const sl=P.services.filter(bookable),full=sel.length>=MAXSV,cl=catList(),keys=[...cl.map(c=>c.key),...[...new Set(sl.map(s=>s.cat))].filter(k=>!cl.some(c=>c.key==k))];
return keys.map(k=>{const rows=sl.filter(s=>s.cat==k);if(!rows.length)return '';const c=cl.find(x=>x.key==k);return `<span class=blk>${esc(c?cn(c):t(k))}</span>`+O(rows,s=>{const on=W.services.includes(s.id);return `<button type=button class=svo aria-pressed="${on}" ${!on&&full?'disabled':''} data-click=svTog data-a="${J([s.id])}"><span class=chk>${I('check')}</span><span class=sn><b>${nm(s)}</b><small>${s.mins||30} ${t('min')}</small></span><span class=pp>${money(s.price||0)}</span></button>`})}).join('')+(full?`<p class=hint>${t('maxSv')}</p>`:'')};
const svSelected=sel=>sel.length?`<div class=svl>${O(sel,x=>`<div class=svi><span><b>${nm(x)}</b><small>${x.mins||30} ${t('min')} · ${money(x.price||0)}</small></span><button type=button class=lnk aria-label="${t('del')}" data-click=sRm data-a="${J([x.id])}">${I('x')}</button></div>`)}${sel.length>1?`<p class=svt><b>${t('total')}: ${money(svTot(sel))}</b> · ${svDur(sel)} ${t('min')}</p><small class=hint>${t('chainNote')}</small>`:''}</div>`:'';
/* day strip: next 14 days; the branch's weekly day off is greyed out */
const dayStrip=()=>{const br=br0(),n=Math.min(+((P.settings||{}).maxdays)||60,14);return `<div class=days role=group aria-label="${t('date')}">${Array.from({length:n},(_,i)=>{const d=cairoDay(i),o=dObj(d),off=isOff(br,d),cap=off?t('off'):W.avail[d]===false?t('dayFull'):i==0?t('today'):i==1?t('tomorrow'):'';return `<button type=button class="dy ${W.avail[d]===false?'fd':''}" aria-pressed="${d==W.date}" ${off?'disabled':''} data-click=pickDay data-a="${J([d])}"><small>${o.toLocaleDateString(loc(),{weekday:'short',timeZone:'UTC'})}</small><b>${o.getUTCDate()}</b><em>${cap||(o.getUTCDate()==1||i==0?o.toLocaleDateString(loc(),{month:'short',timeZone:'UTC'}):'')}</em></button>`}).join('')}</div>`};
const slotBtn=x=>`<button aria-pressed="${x.t==W.time}" class="btn ${x.t==W.time?'':'s'} ${x.free<=0?'full':''}" ${x.free<=0?'disabled aria-label="'+tf(x.t)+' '+t('slotFull')+'"':''} data-click=i13 data-a="${J([x.t])}">${x.free<=0?I('lock'):''}<b>${tf(x.t)}</b>${x.free>0&&x.cap>1&&x.left<x.cap?`<small>${t('slotLeft')} ${x.left}</small>`:''}</button>`;
const slotsHtml=()=>{if(!W.date&&W.loading)return `<div class=slots>${'<div class=skl2></div>'.repeat(8)}</div>`;if(!W.date)return `<p class=slg>${I('calendar-days')} <span>${t('sub2')}</span></p>`;if(W.loading||W.slots==null)return `<div class=slots>${'<div class=skl2></div>'.repeat(8)}</div>`;
const a=W.slots||[];if(!a.length||a.every(x=>x.free<=0))return `<div class=nos role=status><p>${I('calendar-days')} ${whyT(W.why||(a.length?'full':''))}</p></div>`;
const gr=[[t('morning'),x=>mm0(x.t)<720],[t('afternoon'),x=>mm0(x.t)>=720&&mm0(x.t)<1020],[t('evening'),x=>mm0(x.t)>=1020]];
return gr.map(([lb,f])=>{const r=a.filter(f);return r.length?`<div class=tgrp>${lb}</div><div class=slots>${O(r,slotBtn)}</div>`:''}).join('')+(a.some(x=>x.free<=0)?`<p class=slg>${I('lock')} <span>${t('slotLegend')}</span></p>`:'')};
const recap=()=>{const sel=selSv();return `<p class=hint style="margin:-.6rem 0 1rem">${esc(sel.map(x=>nm(x).replace(/<[^>]*>/g,'')).join(' + '))} · ${nm(br0())}</p>`};
const edLn=(n,k)=>`<button type=button class=lnk data-click=stepTo data-a="${J([n])}">${t(k||'edit')}</button>`;
function sideHtml(){const sel=selSv(),br=br0();const ln=(a,b)=>`<div class=ln><span>${a}</span><span>${b}</span></div>`;
return `<h3>${I('calendar-days')} ${t('yourBooking')}</h3>`+(sel.length?O(sel,x=>ln(nm(x),money(x.price||0))):`<p class=emp>${t('noSvcYet').split('.')[0]}</p>`)+(br.id?ln(t('branch'),nm(br)):'')+(W.date?ln(t('date'),longDate(W.date)):'')+(W.time?ln(t('time'),tf(W.time)):'')+(sel.length?`<div class=big2><span>${t('total')}</span><b>${money(svTot(sel))}</b></div><p class=hint style="margin-top:.2rem">${t('dur')}: ${dm(svDur(sel))}</p>`:'')+`<p class=contact>${t('confirmNote')}</p>`}
function wiz(){const sel=selSv(),br=br0(),tot=svTot(sel),dur=svDur(sel);
const dsc0=wz.querySelector('.days'),dsl=dsc0?dsc0.scrollLeft:0;
const body=[
()=>`<span class=blk style="margin-top:0">${t('branch')}</span><div class=brs>${O(P.branches,b=>`<label class=brc><input type=radio name=wbr value=${b.id} ${b.id==W.branch?'checked':''} data-change=i11><b>${nm(b)}</b><small>${esc(b.address||'')}</small><small>${brHrs(b)}</small></label>`)}</div><span class=blk>${t('selSvcs')}</span>${sel.length?svSelected(sel):`<p class=nsv>${I('scissors')} ${t('noSvcYet')}</p>`}${sel.length?`<button type=button class="btn s sm" data-click=moreT aria-expanded="${!!W.more}">${I(W.more?'x':'plus')} ${t('addSvc')}</button>${W.more?`<div style="margin-top:.8rem">${svPicker(sel)}</div>`:''}`:`<div style="margin-top:.8rem">${svPicker(sel)}</div>`}`,
()=>`${recap()}${W.auto&&W.date?`<p class=autod>${I('sparkles')} <span>${t('autoDay')}</span></p>`:''}${dayStrip()}<div class=dpick><label for=wd>${t('otherDate')}</label><input id=wd type=date value="${esc(W.date)}" min="${cairoDay()}" max="${cairoDay((P.settings||{}).maxdays||60)}" data-change=i12></div>${slotsHtml()}`,
()=>`${recap()}<label for=wn>${t('fName')}</label><input id=wn autocomplete=name value="${esc(W.name)}" data-input=i14 data-change=vN aria-describedby=wne><span class=ferr id=wne role=alert></span><label for=wp>${t('fPhone')}</label><input id=wp type=tel dir=ltr inputmode=tel autocomplete=tel value="${esc(W.phone)}" data-input=i15 data-change=vP aria-describedby=wpe><span class=ferr id=wpe role=alert></span><p class=hint style="margin:-.7rem 0 1rem">${t('phoneHint')}</p><label class=cons><input type=checkbox ${W.consent?'checked':''} data-change=i16> <span>${t('consent')} <a href=/privacy.html target=_blank rel=noopener>${t('privacy')}</a></span></label>`,
()=>{let tt=mm0(W.time);const rows=sel.map(x=>{const s0=Math.ceil(tt/30)*30;tt=s0+(+x.mins||30);return `<div class=sr1>${I('scissors')}<div><b>${nm(x)}</b>${sel.length>1?`<small>${tf(hm(s0))} → ${tf(hm(tt))}</small>`:`<small>${x.mins||30} ${t('min')}</small>`}</div><span class=num>${money(x.price||0)}</span></div>`}).join('');
return `<div class=sum>${rows}<div class=sr1>${I('store')}<div>${nm(br)}<small>${esc(br.address||'')}</small></div>${edLn(1)}</div><div class=sr1>${I('calendar-days')}<div>${longDate(W.date)}<small>${tf(W.time)}</small></div>${edLn(2)}</div><div class=sr1>${I('user')}<div>${esc(W.name)}<small dir=ltr style="text-align:start">${esc(W.phone)}</small></div>${edLn(3)}</div><div class="sr1 tot"><span>${t('total')} · ${dm(dur)}</span><b class=num>${money(tot)}</b></div></div><div class=sumnote>${I('bell')}<span>${t('confirmNote')}</span></div><div class=sumnote style="background:var(--info-bg);color:var(--ink)">${I('tag')}<span>${t('payNote')}</span></div>`}][S-1]();
const st=['stp1','stp2','stp3','stp4'];
wz.innerHTML=`<div class=wz-top><button class=lnk data-click=i1>${I('arrow-right','fl')} ${t('cServ')}</button><span class=cap>${t('wzStep').replace('{n}',S).replace('{m}',NSTEP)}</span></div><ol class=steps>${O(st,(k,i)=>`<li class="${i+1<S?'dn':i+1==S?'cu':''}" ${i+1==S?'aria-current=step':''}>${i+1<S?`<button type=button class=sl data-click=stepTo data-a="${J([i+1])}">${I('check')} ${t(k)}</button>`:`<span class=sl>${t(k)}</span>`}</li>`)}</ol><h2 class=stt tabindex=-1>${t('ttl'+S)}</h2><p class=sts>${t('sub'+S)}</p><div class=wz-body>${body}</div>${waAlt()}<p id=fe role=alert aria-live=polite></p><div class=nv><div class=nvs>${sel.length?`<b>${money(tot)}</b><small>${dm(dur)}</small>`:''}</div><button class="btn s" data-click=i17 aria-label="${t('back')}" ${S==1?'hidden':''}>${I('arrow-right','fl')}</button><button class="btn go" data-click=i18>${S==NSTEP?t('confirmBooking'):t('next')} ${S==NSTEP?'':I('arrow-left','fl')}</button></div>`;
sa.innerHTML=sideHtml();const d2=wz.querySelector('.days');if(d2)d2.scrollLeft=dsl}
const hm0=hm;
/* same rule as the server's normPhone: Egyptian mobile (01[0125] + 8 digits, with/without 0 or +20) or an international number */
const phOK=v=>{const d=dg(v).replace(/[^\d+]/g,'').replace(/^\+/,'').replace(/^00/,'');return /^0?1[0125]\d{8}$/.test(d)||/^201[0125]\d{8}$/.test(d)||(/^\d{8,15}$/.test(d)&&!/^0/.test(d))};
/* which field is missing/wrong on the current step (empty string = fine) so the message names it instead of a generic "fill every field" */
const stepErr=()=>[W.services.length&&W.branch?'':'needSvc',!W.date?'needDate':!W.time?'needTime':'',W.name.trim().length<2?'needName':!phOK(W.phone)?'needPhone':!W.consent?'needConsent':'',''][S-1];
const focusTitle=()=>{const h=wz.querySelector('.stt');h&&h.focus({preventScroll:true})};
async function go(d){if(d>0){const er=stepErr();if(er){fe.textContent=t(er);const f=er=='needName'?'wn':er=='needPhone'?'wp':'';if(f){const el=document.getElementById(f);el.setAttribute('aria-invalid','true');el.focus()}return}if(S==NSTEP)return send()}S=Math.max(1,Math.min(NSTEP,S+d));wiz();scrollTo(0,0);focusTitle();entry2()}
async function loadSlots(){const d=W.date,b=W.branch,k=W.services.join(',');W.loading=1;W.slots=null;wiz();let r;try{r=await api(`slots?branch=${b}&service=${k}&date=${esc(d)}&why=1`)}catch(e){r={slots:[],why:'err'}}
if(W.date!=d||W.branch!=b||W.services.join(',')!=k)return;W.slots=r.slots||[];W.why=r.why||'';W.avail[d]=W.slots.some(x=>x.free>0);W.loading=0;if(!((W.slots.find(x=>x.t==W.time)||{}).free>0))W.time='';wiz()}
/* first time on the date step: look for the earliest day that still has a free time (max 7 days) and pre-select it */
async function autoDay(){const b=W.branch,k=W.services.join(','),br=br0();W.tried=true;W.loading=1;wiz();
for(let i=0;i<7;i++){const d=cairoDay(i);if(isOff(br,d))continue;let r;try{r=await api(`slots?branch=${b}&service=${k}&date=${d}&why=1`)}catch(e){break}
if(W.branch!=b||W.services.join(',')!=k||W.date){return}
const a=r.slots||[];W.avail[d]=a.some(x=>x.free>0);if(W.avail[d]){W.date=d;W.slots=a;W.why='';W.loading=0;W.auto=true;wiz();return}}
W.loading=0;wiz()}
const slots=loadSlots;
const waAlt=()=>{const br=br0(),w=waPh((P.settings&&P.settings.wa)||br.phone);if(!w)return '';const sel=selSv().map(x=>nm(x).replace(/<[^>]*>/g,'')).join(' + '),b=nm(br).replace(/<[^>]*>/g,'');const txt=L=='ar'?`أهلاً، عايزة أحجز ${sel?sel+' ':''}في ${b}${W.date?' يوم '+W.date:''}.`:`Hello, I would like to book ${sel?sel+' ':''}at ${b}${W.date?' on '+W.date:''}.`;return `<p class=walt><a class=lnk target=_blank rel=noopener href="https://wa.me/${esc(w)}?text=${encodeURIComponent(txt)}">${I('message-circle')} ${t('waAlt')}</a></p>`};
const entry2=()=>{if(S!=2)return;if(W.date&&W.slots==null)loadSlots();else if(!W.date&&!W.tried)autoDay()};
/* .ics so the client can put the appointment in her calendar (times are Cairo time, converted to UTC) */
const cairoUtc=(d,m)=>{const[y,mo,da]=d.split('-').map(Number),want=Date.UTC(y,mo-1,da,0,m);let u=want;for(let i=0;i<2;i++){const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date(u)).map(x=>[x.type,x.value]));u+=want-Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute)}return new Date(u)};
const icsT=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
let OKD=null;
const makeIcs=o=>{const s=cairoUtc(o.date,mm0(o.time)),e=new Date(s.getTime()+o.dur*6e4),esc2=x=>String(x).replace(/[\\;,]/g,'\\$&').replace(/\n/g,'\\n');return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Eman Gamal Salon//Booking//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+o.ref+'@emangamal',`DTSTAMP:${icsT(new Date())}`,`DTSTART:${icsT(s)}`,`DTEND:${icsT(e)}`,'SUMMARY:'+esc2((L=='ar'?'صالون إيمان جمال — ':'Eman Gamal Salon — ')+o.svc),'LOCATION:'+esc2(o.where),'DESCRIPTION:'+esc2((L=='ar'?'رقم الحجز: ':'Booking ref: ')+o.ref),'END:VEVENT','END:VCALENDAR'].join('\r\n')};
const getTs=()=>new Promise((res,rej)=>{const k=P&&P.settings&&P.settings.ts;if(!k)return res('');const go=()=>{let d=document.getElementById('tsw');if(!d){d=document.createElement('div');d.id='tsw';d.style.cssText='position:fixed;left:0;right:0;bottom:18%;display:flex;justify-content:center;z-index:9999';document.body.appendChild(d)}d.innerHTML='';window.turnstile.render(d,{sitekey:k,appearance:'interaction-only',callback:x=>res(x),'error-callback':()=>rej(),'timeout-callback':()=>rej()})};if(window.turnstile)go();else{const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.onload=go;s.onerror=()=>rej();document.head.appendChild(s)}});
function okView(r){const sel=selSv(),refs=(r.refs||[r.ref]).join(' / '),br=br0(),wp=waPh(br.phone),txt=L=='ar'?`أهلاً، أنا ${W.name}. حجزت موعد ${W.date} ${W.time} في ${nm(br)}. رقم الحجز ${refs}. أرجو التأكيد.`:`Hello, I'm ${W.name}. I booked ${W.date} ${W.time} at ${nm(br)}. Ref ${refs}. Please confirm.`;
OKD={ref:(r.refs||[r.ref])[0],date:W.date,time:W.time,dur:svDur(sel),svc:sel.map(x=>nm(x)).join(' + '),where:nm(br)+(br.address?' — '+br.address:'')};
bv.querySelector('.bk').classList.add('one');sa.innerHTML='';
wz.innerHTML=`<div class=okx><span class=tick>${I('check')}</span><h3>${t('okTitle')}</h3><p>${t('okSub')}</p><div class=refbox><span>${t('refNo')}</span><b dir=ltr>${esc(refs)}</b><button type=button class="btn s sm" data-click=cpRef>${t('copyRef')}</button></div><div class=sum><div class=sr1>${I('scissors')}<div>${sel.map(x=>nm(x)).join('<br>')}</div></div><div class=sr1>${I('store')}<div>${nm(br)}<small>${esc(br.address||'')}</small></div></div><div class=sr1>${I('calendar-days')}<div>${longDate(W.date)}<small>${tf(W.time)}</small></div></div></div><div class=stack>${wp?`<a class="btn wa" target=_blank rel=noopener href="https://wa.me/${esc(wp)}?text=${encodeURIComponent(txt)}">${I('message-circle')} ${t('waConfirm')}</a>`:''}<button type=button class="btn s" data-click=addCal>${I('calendar-days')} ${t('addCal')}</button><a class="btn o" href="/b?r=${encodeURIComponent(r.ref||'')}">${t('manageBk')}</a><button class="btn o" data-click=i1>${t('backHome')}</button></div></div>`;scrollTo(0,0)}
async function send(){if(W.busy)return;W.busy=1;document.querySelectorAll('.nv .btn').forEach(b=>b.disabled=true);try{const ts=await getTs().catch(()=>{throw{error:'forbidden'}});const r=await api('book',{ts,branch_id:W.branch,service_id:W.services[0],service_ids:W.services,date:W.date,time:W.time,name:W.name,phone:dg(W.phone),client_ref:W.cref,consent:true});okView(r)}catch(e){W.busy=0;const f=e&&e.error=='bad'?e.field:'';if(e&&e.error=='full'){S=2;W.slots=null;wiz();await loadSlots();fe.textContent=t('taken')}else if(e&&e.error=='dup'){wiz();fe.textContent=t('dupBk')+(e.ref?' ('+e.ref+')':'')}else if(f=='slot'){S=2;W.slots=null;wiz();await loadSlots();fe.textContent=t('badSlot')}else if(f=='service'){S=1;wiz();fe.textContent=t('badSvc')}else if(f){S=3;wiz();fe.textContent=t(({phone:'needPhone',name:'needName',consent:'needConsent'})[f]||'badInput')}else{wiz();fe.textContent=e&&e.error=='rate'?t('busy'):e&&e.error=='bad'?t('badInput'):t('netErr')}}}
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
const loadP=()=>api('public').then(d=>{P=d;applyLang();seo(d)}).catch(()=>{const g=document.getElementById('g');if(g)g.innerHTML=`<div class=er><p>${t('loadFail')}</p><button class="btn sm" data-click=retryLoad>${t('retry')}</button></div>`});H.retryLoad=function(){const g=document.getElementById('g');if(g)g.innerHTML='<div class=sk></div><div class=sk></div><div class=sk></div><div class=sk></div>';loadP()};(()=>{try{const e=document.getElementById('pd');if(e&&e.textContent.trim()){P=JSON.parse(e.textContent);e.remove();applyLang();seo(P);return}}catch(x){}loadP()})();


/* Event handlers (CSP: no inline handlers). Dispatched by the delegation block in app.js via data-click / data-change / data-input / data-keydown. */
H.i1=function(event,A){show('h')};/* onclick */
H.i2=function(event,A){setLang()};/* onclick */
H.i3=function(event,A){const n=document.querySelector('header.nav'),o=n.classList.toggle('open');document.body.classList.toggle('menuopen',o);this.setAttribute('aria-expanded',o);navSolid()};/* onclick */
H.i4=function(event,A){document.querySelector('header.nav').classList.remove('open');document.body.classList.remove('menuopen');document.getElementById('services').scrollIntoView();q.focus({preventScroll:true})};/* onclick: jump to the search box */
H.i5=function(event,A){book()};/* onclick */
H.i6=function(event,A){Q=this.value;render()};/* oninput */
H.i7=function(event,A){cat=A[0];if(A[1]){Q='';q.value=''}render()};/* onclick */
H.i8=function(event,A){book(A[0])};/* onclick */
H.i9=function(event,A){book();W.branch=A[0];wiz()};/* onclick */
H.svTog=function(event,A){const id=A[0],i=W.services.indexOf(id);if(i>=0)W.services.splice(i,1);else if(W.services.length<MAXSV)W.services.push(id);W.time='';W.slots=null;W.avail={};W.tried=false;W.date='';W.auto=false;if(!W.services.length)W.more=false;wiz()};/* tap a service row: add / remove */
H.moreT=function(event,A){W.more=!W.more;wiz()};
H.sRm=function(event,A){W.services=W.services.filter(x=>x!=A[0]);W.time='';W.slots=null;W.avail={};W.tried=false;W.date='';W.auto=false;wiz()};
H.i11=function(event,A){W.branch=+this.value;W.time='';W.slots=null;W.avail={};W.tried=false;W.date='';W.auto=false;wiz()};/* onchange: branch radio */
H.i12=function(event,A){W.auto=false;W.date=this.value;W.time='';W.slots=null;if(W.date)loadSlots();else wiz()};/* onchange: other date */
H.pickDay=function(event,A){W.auto=false;W.date=A[0];W.time='';W.slots=null;loadSlots()};
H.i13=function(event,A){W.time=A[0];fe.textContent='';wiz()};/* onclick */
H.i14=function(event,A){W.name=this.value;this.removeAttribute('aria-invalid')};/* oninput */
H.i15=function(event,A){W.phone=this.value;this.removeAttribute('aria-invalid')};/* oninput */
H.i16=function(event,A){W.consent=this.checked};/* onchange */
H.vN=function(){const bad=this.value.trim().length<2;this.setAttribute('aria-invalid',bad);document.getElementById('wne').textContent=bad&&this.value?t('needName'):''};/* name checked when the field is left */
H.vP=function(){const bad=!phOK(this.value);this.setAttribute('aria-invalid',bad);document.getElementById('wpe').textContent=bad&&this.value?t('needPhone'):''};
H.i17=function(event,A){go(-1)};/* onclick */
H.i18=function(event,A){go(1)};/* onclick */
H.stepTo=function(event,A){if(A[0]<S){S=A[0];wiz();scrollTo(0,0);focusTitle();entry2()}};
H.cpRef=function(){const v=OKD?OKD.ref:'';const done=()=>{const b=this;const o=b.textContent;b.textContent=t('copied');setTimeout(()=>b.textContent=o,1500)};(navigator.clipboard?navigator.clipboard.writeText(v).then(done,()=>{}):Promise.reject()).catch(()=>{})};
H.addCal=function(){if(!OKD)return;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([makeIcs(OKD)],{type:'text/calendar;charset=utf-8'}));a.download='eman-gamal-booking.ics';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)};
/* ---- content.js: logo images + order/visibility of the sections ---- */
(function(){
document.querySelectorAll('img[data-img]').forEach(i=>{const u=SITE.images[i.dataset.img];if(u)i.src=u});
const hv=document.getElementById('hv'),end=hv&&hv.querySelector('.skip'),lk=document.querySelector('header.nav .lk'),l2=lk&&lk.querySelector('.mmx');
let k=0;
SITE.sections.forEach(x=>{const el=document.getElementById(x.id),a=lk&&lk.querySelector('a[href="#'+x.id+'"]');
 if(!el)return;
 if(!x.show){el.remove();a&&a.remove();return}
 hv.insertBefore(el,end);if(a&&l2)lk.insertBefore(a.closest('.lki')||a,l2);
 el.classList.toggle('alt',k++%2==1)});
})();

H.catGo=function(event,A){cat=A[0];Q='';q.value='';render();if(document.activeElement)document.activeElement.blur();document.getElementById('services').scrollIntoView()};
