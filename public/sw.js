// Cashier shell cache. API calls (/api/*) are never cached or intercepted: orders always go online.
const V='shell-v5-15',SHELL=['/cashier','/app.js','/cashier.js','/theme.css','/content.js','/app.css','/fonts.css','/icons.svg','/cashier.webmanifest','/icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
if(r.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
const nav=r.mode==='navigate';
if(nav&&!u.pathname.startsWith('/cashier'))return;
e.respondWith(fetch(r).then(res=>{if(res.ok&&(nav||SHELL.includes(u.pathname)||u.pathname.startsWith('/fonts/')||u.pathname.startsWith('/img/'))){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(nav?caches.match('/cashier'):Response.error()))))});
