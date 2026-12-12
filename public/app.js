const esc=s=>String(s??"").replace(/[&<>"\x27`]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","\x27":"&#39;","`":"&#96;"}[c]));
/* Delegated event dispatch. Replaces inline on* attributes so the CSP needs no 'unsafe-inline' for scripts.
   Markup carries data-click / data-change / data-input / data-keydown = handler name (+ data-a = JSON args);
   handlers live in the H table of each page script and run with this = the element and event = the DOM event. */
const H={};
['click','change','input','keydown'].forEach(tp=>document.addEventListener(tp,ev=>{
  for(let el=ev.target;el&&el.nodeType===1;el=el.parentElement){
    const n=el.dataset[tp];
    if(n&&H[n]){let A=[];if(el.dataset.a){try{A=JSON.parse(el.dataset.a)}catch(e){}}H[n].call(el,ev,A);if(ev.cancelBubble)break}
  }
}));
const safeImg=v=>{v=String(v??"");return /^\d+$/.test(v)?"/api/img/"+v:/^\/img\/[\w.-]+\.(?:jpe?g|png|webp)$/.test(v)?v:""};
const R=SITE.texts;
const D={ar:{},en:{}};R.split('\n').forEach(l=>{const i=l.indexOf(':'),[a,e]=l.slice(i+1).split('|');D.ar[l.slice(0,i)]=a;D.en[l.slice(0,i)]=e});
let L=['ar','en'].includes(localStorage.L)?localStorage.L:'ar';
const t=k=>D[L][k]||D.ar[k]||k,$=s=>document.querySelector(s),O=(a,f)=>a.map(f).join(''),nm=o=>esc((L=='ar'?o.name_ar||o.name_en:o.name_en||o.name_ar)||'');
const whyT=w=>t('why'+(w?w[0].toUpperCase()+w.slice(1):'None'));
const I=(n,c='')=>`<svg class="ic ${c}"><use href="/icons.svg#${n}"/></svg>`;
const money=n=>(+n).toLocaleString('en')+' '+t('egp');
const api=async(p,b,m)=>{const r=await fetch('/api/'+p,{method:m||(b?'POST':'GET'),headers:{'content-type':'application/json'},body:b?JSON.stringify(b):undefined});const j=await r.json().catch(()=>({}));if(!r.ok)throw j;return j};
function applyLang(){document.documentElement.lang=L;document.documentElement.dir=L=='ar'?'rtl':'ltr';document.querySelectorAll('[data-i]').forEach(e=>e.textContent=t(e.dataset.i));const b=$('#lb');if(b)b.textContent=L=='ar'?'EN':'عربي';window.render&&render()}
function setLang(){L=L=='ar'?'en':'ar';localStorage.L=L;applyLang()}
let mdn=null;document.addEventListener('mousedown',e=>{mdn=e.target});document.addEventListener('keydown',e=>{if(e.key=='Escape'&&$('#m')&&$('#m').innerHTML)closeM()});
const ask=(msg,o)=>new Promise(res=>{o=o||{};const ov=document.createElement('div');ov.className='modal cf';ov.innerHTML=`<div class=box role=alertdialog aria-modal=true aria-labelledby=cft><div class=cfi>${o.danger?'!':'?'}</div><h3 id=cft>${t(o.danger?'askDelT':'askSure')}</h3><p></p>${o.danger?`<small>${t(o.note||'askUndo')}</small>`:''}<div class=acts><button class="btn o" type=button data-r=0>${t('askNo')}</button><button class="btn ${o.danger?'dg':''}" type=button data-r=1>${t(o.danger?(o.yes||'askYes'):'askOk')}</button></div></div>`;ov.querySelector('p').textContent=msg;const k=e=>{if(e.key==='Escape')f(0)},f=v=>{document.removeEventListener('keydown',k);ov.remove();res(!!v)};ov.addEventListener('click',e=>{if(e.target===ov)f(0);const b=e.target.closest('[data-r]');if(b)f(+b.dataset.r)});document.addEventListener('keydown',k);document.body.appendChild(ov);ov.querySelector('[data-r="0"]').focus()});
const modal=h=>{$('#m').innerHTML=`<div class=modal data-click=g1><div class=box role=dialog aria-modal=true>${h}</div></div>`;const f=$('#m').querySelector('input,select,button');f&&f.focus()},closeM=()=>$('#m').innerHTML='';
const errMsg=e=>e&&e.error?(({bad:'badInput',forbidden:'forbidden',conflict:'conflict',nf:'nf',rate:'rateErr',auth:'forbidden',full:'taken',cap_full:'capFull',paid:'bkPaid',over:'stfOver',branch_busy:'branchBusy',last_branch:'lastBranch',no_add:'noAddBranch'})[e.error]||'netErr'):'netErr';
function toast(m,k){let w=document.getElementById('tw');if(!w){w=document.createElement('div');w.id='tw';w.setAttribute('aria-live','polite');w.setAttribute('role','status');document.body.appendChild(w)}const x=document.createElement('div');x.className='toast '+(k||'ok');x.textContent=m;w.appendChild(x);setTimeout(()=>x.remove(),k=='err'?5000:2500)}
const act=async(fn,ok,btn)=>{if(btn){if(btn.dataset.busy)return;btn.dataset.busy=1;btn.disabled=true}try{const r=await fn();ok&&toast(t(ok));return r}catch(e){if(e&&e.error=='auth'){location.reload();return}toast(t(errMsg(e)),'err')}finally{if(btn){delete btn.dataset.busy;btn.disabled=false}}};
window.addEventListener('unhandledrejection',e=>{if(e.reason&&e.reason.error)toast(t(errMsg(e.reason)),'err')});
const waPh=p=>{p=String(p||'').replace(/\D/g,'');return p.startsWith('0')?'20'+p.slice(1):p};
const waMsg=(x,kind)=>{const n=x.name,sv=L=='ar'?x.sa||x.svc_ar:x.se||x.svc_en,d=x.date+' '+x.time;if(kind=='q')return L=='ar'?`أهلاً ${n}، وصلنا طلب حجزك في صالون إيمان جمال: ${sv} يوم ${d}. رقم الحجز ${x.ref}. تحبي نأكد الموعد؟ ردّي علينا بكلمة "تأكيد" وهنثبّته.`:`Hello ${n}, we received your booking request at Eman Gamal Salon: ${sv} on ${d}. Ref ${x.ref}. Shall we confirm it? Reply "Confirm" and we will lock it in.`;return L=='ar'?(kind=='c'?`أهلاً ${n}، تم تأكيد حجزك في صالون إيمان جمال: ${sv} يوم ${d}. رقم الحجز ${x.ref}.`:`أهلاً ${n}، تذكير بموعدك في صالون إيمان جمال: ${sv} يوم ${d}. لو محتاجة تغيّري الموعد من فضلك كلّمينا. رقم الحجز ${x.ref}.`):(kind=='c'?`Hello ${n}, your booking at Eman Gamal Salon is confirmed: ${sv} on ${d}. Ref ${x.ref}.`:`Hello ${n}, a reminder of your appointment at Eman Gamal Salon: ${sv} on ${d}. Please contact us if you need to change it. Ref ${x.ref}.`)};
const waLink=(x,kind)=>'https://wa.me/'+waPh(x.phone)+'?text='+encodeURIComponent(waMsg(x,kind));
/* One WhatsApp message for several services booked together (same client, back to back): lists every service with its start → end time and every ref. */
const hm=m=>m==null?'':String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const bkEnd=x=>x.end_min!=null&&x.end_min>0?hm(x.end_min):'';
const bkRange=x=>x.time+(bkEnd(x)?' → '+bkEnd(x):'');
const waGrpMsg=l=>{if(l.length<2)return waMsg(l[0],'q');const x=l[0],n=x.name,ar=L=='ar',ln=l.map((y,i)=>(i+1)+') '+(ar?y.sa||y.svc_ar:y.se||y.svc_en)+' — '+bkRange(y)).join('\n'),rf=l.map(y=>y.ref).join(ar?'، ':', ');return ar?`أهلاً ${n}، وصلنا طلب حجزك في صالون إيمان جمال يوم ${x.date}:\n${ln}\nأرقام الحجز: ${rf}.\nتحبي نأكد المواعيد؟ ردّي علينا بكلمة \"تأكيد\" وهنثبّتها كلها.`:`Hello ${n}, we received your booking request at Eman Gamal Salon for ${x.date}:\n${ln}\nRefs: ${rf}.\nShall we confirm? Reply \"Confirm\" and we will lock them all in.`};
const waGrpLink=l=>'https://wa.me/'+waPh(l[0].phone)+'?text='+encodeURIComponent(waGrpMsg(l));
let _pn=null,_ac=null;const _bt=document.title;document.addEventListener('click',()=>{try{_ac=_ac||new(window.AudioContext||window.webkitAudioContext)()}catch(e){}},{once:true});
const notifyNew=n=>{if(_pn!==null&&n>_pn){toast(t('newBooking'));try{if(_ac){const o=_ac.createOscillator(),g=_ac.createGain();o.connect(g);g.connect(_ac.destination);o.frequency.value=880;g.gain.value=.08;o.start();o.stop(_ac.currentTime+.25)}}catch(e){}}_pn=n;document.title=(n?'('+n+') ':'')+_bt};
const tomorrow=()=>cairoDay(1);
function manualModal(o){const sv=o.services.filter(s=>s.cat!='product'&&s.active!==0&&!s.group&&!(s.parent_id&&!o.services.some(p=>p.id==s.parent_id&&p.active!==0)));
modal(`<div class=mh><h3>${t('manualBk')}</h3><button class="btn s ibtn" data-click=g2 aria-label="${t('closeBtn')}">${I('x')}</button></div><div class=fg>${o.branches?`<label class=f for=mbb><span>${t('branch')}</span><select id=mbb>${O(o.branches,b=>`<option value=${b.id}>${nm(b)}</option>`)}</select></label>`:''}<label class=f for=mbs><span>${t('reqService')}</span><select id=mbs>${O(sv,x=>`<option value=${x.id}>${nm(x)}</option>`)}</select></label><label class=f for=mbd><span>${t('date')}</span><input type=date id=mbd min="${cairoDay()}" value="${cairoDay()}"></label><label class=f for=mbt><span>${t('pickTime')}</span><select id=mbt></select></label><label class=f for=mbn><span>${t('name')}</span><input id=mbn autocomplete=off></label><label class=f for=mbp><span>${t('phone')}</span><input id=mbp type=tel dir=ltr autocomplete=off></label><label class="f w" for=mbo><span>${t('bkNote')}</span><input id=mbo maxlength=200></label></div><div class=acts><button class=btn id=mbk>${t('save')}</button></div>`);
const g=id=>document.querySelector('#m #'+id),sl=async()=>{try{const r=await api(`slots?branch=${o.branches?g('mbb').value:o.branch}&service=${g('mbs').value}&date=${g('mbd').value}&why=1`);g('mbt').innerHTML=r.slots.filter(x=>x.free>0).map(x=>`<option>${x.t}</option>`).join('')||`<option value="">${esc(whyT(r.why))}</option>`}catch(e){g('mbt').innerHTML=`<option value="">${esc(t('whyErr'))}</option>`}};
['mbs','mbd'].concat(o.branches?['mbb']:[]).forEach(i=>g(i).onchange=sl);sl();
g('mbk').onclick=()=>act(async()=>{await api('bookings/manual',{branch_id:o.branches?+g('mbb').value:o.branch,service_id:+g('mbs').value,date:g('mbd').value,time:g('mbt').value,name:g('mbn').value,phone:dg(g('mbp').value),note:g('mbo').value});closeM();o.done&&await o.done()},'saved',g('mbk'))}
const out=async()=>{await api('logout',{});location.reload()};
async function guard(roles,go){const r=await api('me').catch(()=>({me:null}));r.setup=!r.me&&location.hash=='#setup';if(r.me&&roles.includes(r.me.role))return go(r.me);
document.body.innerHTML=`<div class="modal lgn"><form class=box id=lf novalidate><img class=lgo src=${SITE.images.loginLogo} width=110 height=111 alt="Eman Gamal Beauty Salon"><h2>${r.setup?t('setup'):(roles.includes('cashier')?t('cashLogin'):t('login'))}</h2><label class=fl for=u>${t('user')}</label><input id=u autocomplete=${roles.includes('cashier')&&!r.setup?'off':'username'} autocapitalize=none spellcheck=false placeholder="${t('user')}"><label class=fl for=p>${t('pass')}</label><div class=pw><input id=p type=password autocomplete="${r.setup||roles.includes('cashier')?'new-password':'current-password'}" placeholder="${t('pass')}"><button type=button class=pwb id=pwb aria-label="${t('showPw')}">${t('showPw')}</button></div>${r.setup?`<label class=fl for=n>${t('name')}</label><input id=n placeholder="${t('name')}"><label class=fl for=tk>Setup token</label><input id=tk type=password autocomplete=off placeholder="Setup token">`:''}<p id=er role=alert></p><button class=btn style=width:100% id=lg type=submit>${t('login')}</button></form></div>`;
pwb.onclick=()=>{const h=p.type=='password';p.type=h?'text':'password';pwb.textContent=t(h?'hidePw':'showPw');pwb.setAttribute('aria-label',pwb.textContent);p.focus()};u.focus();
lf.onsubmit=async ev=>{ev.preventDefault();er.textContent='';lg.disabled=true;lg.classList.add('ld');try{if(r.setup)await api('setup',{username:u.value,password:p.value,name:n.value,token:tk.value});await api('login',{username:u.value,password:p.value});location.reload()}catch(e){lg.disabled=false;lg.classList.remove('ld');er.textContent=t(e&&e.error=='rate'?'rateErr':'bad');lf.classList.remove('shk');void lf.offsetWidth;lf.classList.add('shk')}}}
const shrink=f=>new Promise(ok=>{const i=new Image();i.onload=()=>{const s=Math.min(1,900/i.width),c=document.createElement('canvas');c.width=i.width*s;c.height=i.height*s;c.getContext('2d').drawImage(i,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.85).split(',')[1])};i.src=URL.createObjectURL(f)});

const poll=(fn,ms=45000)=>{let bad=0,t0;const run=async()=>{if(document.hidden)return;try{await fn();bad=0}catch(e){if(e&&e.error=='auth'){location.reload();return}bad=Math.min(bad+1,5)}clearTimeout(t0);t0=setTimeout(run,ms*2**bad)};document.addEventListener('visibilitychange',()=>{if(!document.hidden)run()});t0=setTimeout(run,ms)};

const dg=s=>String(s??'').replace(/[٠-٩۰-۹]/g,c=>{const i='٠١٢٣٤٥٦٧٨٩'.indexOf(c);return i>=0?i:'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)});
const cairoDay=(n=0)=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo'}).format(new Date(Date.now()+n*864e5));
document.addEventListener('DOMContentLoaded',()=>{const y=document.getElementById('yr');if(y)y.textContent=new Date().getFullYear()});

/* Event handlers (CSP: no inline handlers). Dispatched by the delegation block in app.js via data-click / data-change / data-input / data-keydown. */
H.g1=function(event,A){event.target==this&&mdn==this&&closeM()};/* onclick */
H.g2=function(event,A){closeM()};/* onclick */
