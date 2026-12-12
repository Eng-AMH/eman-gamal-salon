/* booking terms: text is written by the admin (Admin > Settings); the static text in terms.html is the fallback */
(()=>{const box=document.getElementById('tx');if(!box)return;
const paras=(txt,tgt)=>String(txt||'').split(/\n{2,}/).map(x=>x.trim()).filter(Boolean).forEach(b=>{const p=document.createElement('p');p.style.whiteSpace='pre-line';p.textContent=b;tgt.appendChild(p)});
fetch('/api/terms').then(r=>r.ok?r.json():null).then(d=>{if(!d||!(d.ar||d.en))return;box.textContent='';
if(d.ar)paras(d.ar,box);
if(d.en){const w=document.createElement('div');w.dir='ltr';w.lang='en';if(d.ar){const h=document.createElement('h2');h.textContent='English';w.appendChild(h)}paras(d.en,w);box.appendChild(w)}
}).catch(()=>{})})();
