/* v5.35 Sections ("الأصناف") and items page of the admin.
   A section is the heading (a service row with items under it); an item is a stage row with its own image, price and discount ticket.
   Items are saved one by one through POST /api/items. Handlers are dispatched by the delegation block in app.js (data-click / data-change / data-input). */
let SEC=null,IM={};
const discOn=x=>+x.disc_pct>0&&(!x.disc_until||+x.disc_until>Date.now());
const itPrice=x=>discOn(x)?Math.round(+x.price*(100-+x.disc_pct))/100:+x.price;
const itName=x=>L=='ar'?(x.stage_ar||x.name_ar):(x.stage_en||x.stage_ar||x.name_en||x.name_ar);
const kidsOf=id=>SV.filter(x=>x.parent_id==id);
const toLocal=ms=>ms?new Date(ms-new Date(ms).getTimezoneOffset()*6e4).toISOString().slice(0,16):'';
const fromLocal=v=>v?new Date(v).getTime():null;
const tktH=x=>discOn(x)?`<span class=tkt>-${+x.disc_pct}%</span>${x.disc_until?`<span class=tmr data-until=${+x.disc_until}>${fmtLeft(+x.disc_until-Date.now())}</span>`:''}`:'';
const imgOf=(x,par)=>safeImg(x.img)||(par?safeImg(par.img):'');
const priceH=x=>discOn(x)?`<s class=was>${money(x.price)}</s> ${money(itPrice(x))}`:money(x.price);
const picH=(u,c)=>u?`<img src="${esc(u)}" alt loading=lazy>`:I(c||'sparkles');

const secCard=s=>{const ks=kidsOf(s.id),f=ks.find(k=>safeImg(k.img));return `<button type=button class=sec-c data-click=itSec data-a="${esc(JSON.stringify([s.id]))}"><span class=itp>${picH(safeImg(s.img)||(f&&safeImg(f.img)),ci(s.cat))}</span><b>${nm(s)}</b><small>${esc(cn(s.cat))} · ${ks.length} ${t('itemsN')}</small><span class=itpr>${s.active?'':`<span class="pill off">${t('off')}</span>`}</span></button>`};
const itemCard=(x,par)=>`<button type=button class="itc${x.active?'':' off'}" data-click=itOpen data-a="${esc(JSON.stringify([x.id]))}"><span class=itp>${picH(imgOf(x,par),ci(par&&par.cat))}${tktH(x)}</span><b>${esc(itName(x))}</b><small>${x.mins?x.mins+' '+t('min'):''}${x.active?'':' · '+t('off')}</small><span class=itpr>${priceH(x)}</span></button>`;

const itemsPage=()=>{
  const s=SEC&&SV.find(v=>v.id==SEC&&!v.parent_id);
  if(!s){SEC=null;return hd('secsT')+`<p class=hint>${t('secHint')}</p><div class=sec-g>${O(SV.filter(v=>!v.parent_id&&v.cat!='product'),secCard)}<button type=button class="sec-c new" data-click=edS>${I('plus')} ${t('secNew')}</button></div>`+(SV.some(v=>!v.parent_id&&v.cat=='product')?`<h2 style="margin:1.4rem 0 .4rem">${t('product')}</h2><div class=pn><table>${th('services','price','cstat','')}<tbody>${O(SV.filter(v=>!v.parent_id&&v.cat=='product'),p=>`<tr><td><span class=nmc>${thumb(p)}<b>${nm(p)}</b></span></td><td>${money(p.price)}</td><td><span class="pill ${p.active?'on':'off'}">${t(p.active?'active':'off')}</span></td><td>${ed('edS',[p.id])}</td></tr>`)}</tbody></table></div>`:'');}
  const ks=kidsOf(s.id);
  return `<div class=pgh><h1>${nm(s)}</h1><div class=acts><button class="btn o" data-click=itBack>${t('secBack')}</button><button class="btn o" data-click=edS data-a="${esc(JSON.stringify([s.id]))}">${I('pencil')} ${t('secEdit')}</button><button class=btn data-click=itNew data-a="${esc(JSON.stringify([s.id]))}">${I('plus')} ${t('itemNew')}</button></div></div><p class=hint>${esc(cn(s.cat))}</p>${ks.length?`<div class=sec-g>${O(ks,x=>itemCard(x,s))}<button type=button class="itc new" data-click=itNew data-a="${esc(JSON.stringify([s.id]))}">${I('plus')} ${t('itemNew')}</button></div>`:`<div class=em>${I('sparkles')}<span>${t('secEmpty')}</span></div>`}`;
};

/* ---------- item details (wide dialog) ---------- */
function itEd(id,pid){
  const x=id?SV.find(v=>v.id==id):{active:1,price:0,mins:'',parent_id:pid},par=SV.find(v=>v.id==x.parent_id)||{};
  IM={id:id||0,parent:x.parent_id,img:x.img&&String(x.img)!=String(par.img||'')?String(x.img):null,par};
  modal(`<div class=mh><h3>${esc(nm(par))} · ${t(id?'itemEdit':'itemNew')}</h3><button class="btn s ibtn" data-click=a38 aria-label="${t('closeBtn')}">${I('x')}</button></div>
<div class=itm-g><div><div class=itpv id=ipv></div><div style="margin-top:.7rem"><input type=file accept="image/jpeg,image/png,image/webp" data-change=itImg><small id=ist></small> <button type=button class="btn s" data-click=itRmImg>${t('rmImg')}</button></div></div>
<div class=fg>${F('name_ar',`<input id=ia maxlength=80 value="${esc(x.stage_ar||'')}" placeholder="${t('itName')}">`)}${F('name_en',`<input id=ie maxlength=80 value="${esc(x.stage_en&&x.stage_en!=x.stage_ar?x.stage_en:'')}">`)}${F('price',`<input id=ip type=number min=0 max=1000000 step=1 value=${+x.price||0} data-input=itPv>`)}${F('itMins',`<input id=im type=number min=0 max=600 step=5 value="${x.mins&&x.mins!=par.mins?+x.mins:''}">`)}<label class="f w" style="display:flex;gap:.6rem;align-items:center"><input id=iac type=checkbox ${x.active?'checked':''}> ${t('active')}</label></div>
<div class=disc-b><h4>${t('discT')}</h4><div class=fg>${F('discPct',`<input id=idp type=number min=0 max=90 step=1 value="${+x.disc_pct||''}" placeholder="0" data-input=itPv>`)}${F('discEnd',`<input id=idu type=datetime-local value="${toLocal(+x.disc_until)}" data-input=itPv data-change=itPv>`)}</div><div class=disc-q><button type=button class="btn s" data-click=itQ data-a="[1]">${t('disc1')}</button><button type=button class="btn s" data-click=itQ data-a="[3]">${t('disc3')}</button><button type=button class="btn s" data-click=itQ data-a="[7]">${t('disc7')}</button><button type=button class="btn s" data-click=itClr>${t('discClr')}</button></div><small>${t('discNoEnd')}</small><div class=disc-p id=idv></div></div></div>
<div class=acts><button class=btn id=isv data-click=itSave>${t('save')}</button></div>`);
  $('#m .box').classList.add('wide');itPv();
}
const itVals=()=>{const g=i=>V(i);return{pr:+g('ip').value||0,dp:Math.max(0,Math.min(90,Math.floor(+g('idp').value)||0)),du:fromLocal(g('idu').value)}};
function itPv(){
  if(!V('ipv'))return;const v=itVals(),on=v.dp>0&&(!v.du||v.du>Date.now()),u=safeImg(IM.img)||safeImg(IM.par.img);
  V('ipv').innerHTML=(u?`<img src="${esc(u)}" alt>`:I(ci(IM.par.cat)))+(on?`<span class=tkt>-${v.dp}%</span>${v.du?`<span class=tmr data-until=${v.du}>${fmtLeft(v.du-Date.now())}</span>`:''}`:'');
  V('idv').innerHTML=v.dp>0?`${on?'':'⚠ '+t('tkOff')+' · '}${t('discNow')}: <b>${money(Math.round(v.pr*(100-v.dp))/100)}</b> <small>${t('discWas')} ${money(v.pr)}</small>`:'';
}
H.itPv=function(){itPv()};
H.itQ=function(e,A){V('idu').value=toLocal(Date.now()+A[0]*864e5);if(!+V('idp').value)V('idp').value=10;itPv()};
H.itClr=function(){V('idp').value='';V('idu').value='';itPv()};
H.itSec=function(e,A){SEC=A[0];render()};
H.itBack=function(){SEC=null;render()};
H.itOpen=function(e,A){itEd(A[0])};
H.itNew=function(e,A){itEd(0,A[0])};
H.itRmImg=function(){IM.img=null;itPv()};
H.itImg=async function(){const f=this.files[0],b=V('isv'),u=V('ist');if(!f)return;b.disabled=true;u.textContent=t('uploading');const tm=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no({error:'netErr'}),ms))]);try{const d=await tm(shrink(f),20000),j=await tm(api('img',{mime:'image/jpeg',data:d}),45000);IM.img=String(j.id);itPv()}catch(e){toast(t(errMsg(e)),'err')}b.disabled=false;u.textContent='';this.value=''};
H.itSave=function(){const b=this,v=itVals();act(async()=>{await api('items',{id:IM.id||undefined,parent_id:IM.parent,name_ar:V('ia').value,name_en:V('ie').value,price:v.pr,mins:V('im').value,img:IM.img||'',active:V('iac').checked,disc_pct:v.dp,disc_until:v.dp?v.du:null});closeM();await load();render()},'saved',b)};
setInterval(()=>{document.querySelectorAll('.tmr[data-until]').forEach(e=>{const d=+e.dataset.until-Date.now();e.textContent=d>0?fmtLeft(d):t('tkOff')})},1000);
