const E=new TextEncoder();
const J=(d,s=200,h={})=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json',...h}});
const u64=s=>btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
const sig=async(k,m)=>{const key=await crypto.subtle.importKey('raw',E.encode(k),{name:'HMAC',hash:'SHA-256'},false,['sign']);return u64(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC',key,E.encode(m)))))};
const pbk=async(p,s)=>{const key=await crypto.subtle.importKey('raw',E.encode(p),'PBKDF2',false,['deriveBits']);return u64(String.fromCharCode(...new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:E.encode(s),iterations:1e5},key,256))))};
const ST=[['hair','الشعر والاستشوار','Hair & Dryer',4,2],['nails','الأظافر','Nails',3,2],['makeup','المكياج','Makeup',2,1],['skin','البشرة','Skin',2,1],['wax','إزالة الشعر','Waxing',2,1],['spa','المساج','Massage',2,1]];
const SV=[['skin','عناية بالبشرة','Skin Care',400,60,'skin'],['hair','خدمات الشعر','Hair Services',350,60,'hair'],['makeup','مكياج احترافي','Professional Makeup',600,90,'makeup'],['nails','خدمات الأظافر','Nail Services',250,60,'nails'],['skin','علاجات متقدمة','Advanced Treatments',700,75,'adv'],['hair','صبغات الشعر','Hair Coloring',550,120,'color'],['spa','مساج واسترخاء','Massage & Relax',500,60,'spa'],['wax','إزالة الشعر','Hair Removal',200,45,'wax']];
const SCHEMA=["create table cfg(k text primary key,v text)","create table branches(id integer primary key autoincrement,name_ar text,name_en text)",
"create table stations(id integer primary key autoincrement,branch_id int,code text,name_ar text,name_en text,seats int default 1,unique(branch_id,code))",
"create table services(id integer primary key autoincrement,cat text,station text,name_ar text,name_en text,price real,mins int,img text,active int default 1)",
"create table users(id integer primary key autoincrement,username text unique,hash text,salt text,name text,role text,branch_id int,active int default 1)",
"create table bookings(id integer primary key autoincrement,branch_id int,service_id int,date text,time text,name text,phone text,status text default 'pending',created int)",
"create table orders(id integer primary key autoincrement,branch_id int,user_id int,items text,total real,method text,created int)",
"create table shifts(id integer primary key autoincrement,user_id int,branch_id int,in_at int,out_at int)",
"create table images(id integer primary key autoincrement,mime text,data text)","create index ib on bookings(branch_id,date)",
"insert into branches(name_ar,name_en) values('دمياط الجديدة','New Damietta'),('كفر سعد','Kafr Saad')",
...ST.flatMap(([c,a,e,x,y])=>[`insert into stations(branch_id,code,name_ar,name_en,seats) values(1,'${c}','${a}','${e}',${x})`,`insert into stations(branch_id,code,name_ar,name_en,seats) values(2,'${c}','${a}','${e}',${y})`]),
...SV.map(([c,a,e,p,m,i])=>`insert into services(cat,station,name_ar,name_en,price,mins,img) values('${c}','${c}','${a}','${e}',${p},${m},'/img/${i}.jpg')`),
"insert into services(cat,name_ar,name_en,price,mins) values('product','شامبو مغذي','Nourishing Shampoo',180,0),('product','كريم ترطيب','Moisturizer',250,0)"];
let ready,SK;
const boot=env=>ready||(ready=(async()=>{if(!(await env.DB.prepare("select 1 from sqlite_master where name='cfg'").first()))await env.DB.batch(SCHEMA.map(s=>env.DB.prepare(s)));
SK=env.SECRET;if(!SK){let r=await env.DB.prepare("select v from cfg where k='secret'").first();if(!r){await env.DB.prepare("insert or ignore into cfg values('secret',?)").bind(crypto.randomUUID()+crypto.randomUUID()).run();r=await env.DB.prepare("select v from cfg where k='secret'").first()}SK=r.v}})().catch(e=>{ready=null;throw e}));
const mm=t=>{const[h,m]=t.split(':');return +h*60+ +m};
async function free(q,branch,sid,date){const s=await q('select * from services where id=?',sid).first();if(!s)throw new Error('bad');const code=s.station||s.cat,d=s.mins||30;
const st=await q('select seats from stations where branch_id=? and code=?',branch,code).first(),cap=st?st.seats:1;
const bs=(await q("select b.time,coalesce(nullif(sv.mins,0),30) m from bookings b join services sv on sv.id=b.service_id where b.branch_id=? and b.date=? and b.status!='cancelled' and coalesce(sv.station,sv.cat)=?",branch,date,code).all()).results;
return{left:t=>cap-bs.filter(b=>mm(b.time)<mm(t)+d&&mm(t)<mm(b.time)+b.m).length}}
export default{async fetch(r,env){const u=new URL(r.url),p=u.pathname;if(!p.startsWith('/api/'))return env.ASSETS.fetch(r);
try{await boot(env);return await api(r,env,u,p)}catch(e){return J({error:e.message},e.message=='403'?403:500)}}};
async function api(r,env,u,p){
const m=r.method,k=m+' '+p,q=(s,...a)=>env.DB.prepare(s).bind(...a);
const all=async(s,...a)=>(await q(s,...a).all()).results,one=(s,...a)=>q(s,...a).first();
const B=m=='GET'?{}:await r.json().catch(()=>({}));
let me=null;const c=(r.headers.get('cookie')||'').match(/s=([^;]+)/);
if(c){const[a,s]=c[1].split('.');if(s&&s===await sig(SK,a)){const x=JSON.parse(atob(a.replace(/-/g,'+').replace(/_/g,'/')));if(x.exp>Date.now())me=x}}
const need=(...ro)=>{if(!me||(ro.length&&!ro.includes(me.role)))throw new Error('403')};
const nU=async()=>(await one('select count(*) n from users')).n;
const sc=me&&me.role=='admin'?0:me&&me.branch;
if(k=='GET /api/public')return J({branches:await all('select * from branches'),services:await all('select * from services where active=1')});
if(k=='GET /api/me'){if(!me)return J({me:null,setup:!(await nU())});return J({me:await one('select id,name,role,branch_id from users where id=?',me.id)})}
if(k=='POST /api/setup'){if(await nU()||!B.username||!B.password)throw new Error('403');const s=crypto.randomUUID();await q("insert into users(username,hash,salt,name,role) values(?,?,?,?,'admin')",B.username,await pbk(B.password,s),s,B.name||B.username).run();return J({ok:1})}
if(k=='POST /api/login'){const x=await one('select * from users where username=? and active=1',B.username||'');
if(!x||await pbk(B.password||'',x.salt)!==x.hash)return J({error:'bad'},401);
let sid=0;if(x.role!='admin')sid=(await q('insert into shifts(user_id,branch_id,in_at) values(?,?,?)',x.id,x.branch_id,Date.now()).run()).meta.last_row_id;
const a=u64(JSON.stringify({id:x.id,role:x.role,branch:x.branch_id,sid,exp:Date.now()+432e5}));
return J({ok:1},200,{'set-cookie':`s=${a}.${await sig(SK,a)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=43200`})}
if(k=='POST /api/logout'){if(me&&me.sid)await q('update shifts set out_at=? where id=?',Date.now(),me.sid).run();return J({ok:1},200,{'set-cookie':'s=; Path=/; Max-Age=0'})}
if(k=='POST /api/book'){const{branch_id,service_id,date,time,name,phone}=B;if(!(branch_id&&service_id&&date&&time&&name&&phone))throw new Error('bad');
if((await free(q,+branch_id,+service_id,date)).left(time)<=0)return J({error:'full'},409);
await q('insert into bookings(branch_id,service_id,date,time,name,phone,created) values(?,?,?,?,?,?,?)',branch_id,service_id,date,time,String(name).slice(0,80),String(phone).slice(0,20),Date.now()).run();return J({ok:1})}
if(k=='GET /api/slots'){const g=u.searchParams,f=await free(q,+g.get('branch'),+g.get('service'),g.get('date')),o=[];for(let m=600;m<=1290;m+=30){const t=String(m/60|0).padStart(2,'0')+':'+(m%60?'30':'00');o.push({t,free:f.left(t)})}return J(o)}
if(k=='GET /api/stations'){need('admin');return J(await all('select * from stations order by code,branch_id'))}
if(k=='POST /api/stations'){need('admin');const code=B.code||'s'+Date.now().toString(36);await env.DB.batch((await all('select id from branches')).map(b=>q('insert into stations(branch_id,code,name_ar,name_en,seats) values(?,?,?,?,?) on conflict(branch_id,code) do update set name_ar=excluded.name_ar,name_en=excluded.name_en,seats=excluded.seats',b.id,code,B.name_ar,B.name_en,Math.max(0,+(B.seats||{})[b.id]||0))));return J({ok:1})}
if(k=='DELETE /api/stations'){need('admin');await q('delete from stations where code=?',u.searchParams.get('code')).run();return J({ok:1})}
if(k=='GET /api/bookings'){need();return J(await all('select b.*,s.name_ar sa,s.name_en se from bookings b left join services s on s.id=b.service_id where (?=0 or b.branch_id=?) order by b.date desc,b.time desc limit 200',sc,sc))}
if(k=='PATCH /api/bookings'){need();await q('update bookings set status=? where id=? and (?=0 or branch_id=?)',B.status,B.id,sc,sc).run();return J({ok:1})}
if(k=='POST /api/orders'){need('cashier');const ids=(B.items||[]).map(i=>+i.id);if(!ids.length)throw new Error('bad');
const rows=await all(`select id,price,name_ar,name_en from services where id in (${ids.map(()=>'?').join()})`,...ids);let tot=0;
const it=rows.map(s=>{const n=Math.max(1,+B.items.find(i=>i.id==s.id).qty);tot+=n*s.price;return{id:s.id,n,p:s.price,a:s.name_ar,e:s.name_en}});
await q('insert into orders(branch_id,user_id,items,total,method,created) values(?,?,?,?,?,?)',me.branch,me.id,JSON.stringify(it),tot,B.method=='card'?'card':'cash',Date.now()).run();return J({ok:1,total:tot})}
if(k=='GET /api/services'){need('admin');return J(await all('select * from services'))}
if(k=='POST /api/services'){need('admin');const v=[B.cat,B.station||null,B.name_ar,B.name_en,+B.price,+B.mins,B.img||null,B.active?1:0];
B.id?await q('update services set cat=?,station=?,name_ar=?,name_en=?,price=?,mins=?,img=?,active=? where id=?',...v,B.id).run():await q('insert into services(cat,station,name_ar,name_en,price,mins,img,active) values(?,?,?,?,?,?,?,?)',...v).run();return J({ok:1})}
if(k=='DELETE /api/services'){need('admin');await q('delete from services where id=?',u.searchParams.get('id')).run();return J({ok:1})}
if(k=='POST /api/branches'){need('admin');B.id?await q('update branches set name_ar=?,name_en=? where id=?',B.name_ar,B.name_en,B.id).run():await q('insert into branches(name_ar,name_en) values(?,?)',B.name_ar,B.name_en).run();return J({ok:1})}
if(k=='GET /api/users'){need('admin');return J({users:await all('select id,username,name,role,branch_id,active from users'),shifts:await all('select s.*,u.name from shifts s join users u on u.id=s.user_id order by s.in_at desc limit 40')})}
if(k=='POST /api/users'){need('admin');const a=[B.username,B.name,B.role=='admin'?'admin':'cashier',B.branch_id||null,B.active?1:0];
if(B.id){await q('update users set username=?,name=?,role=?,branch_id=?,active=? where id=?',...a,B.id).run();if(B.password){const s=crypto.randomUUID();await q('update users set hash=?,salt=? where id=?',await pbk(B.password,s),s,B.id).run()}}
else{if(!B.password)throw new Error('bad');const s=crypto.randomUUID();await q('insert into users(username,name,role,branch_id,active,hash,salt) values(?,?,?,?,?,?,?)',...a,await pbk(B.password,s),s).run()}return J({ok:1})}
if(k=='GET /api/stats'){need('admin');return J({customers:(await one('select count(distinct phone) n from bookings')).n,month:(await one('select count(*) n from bookings where created>?',Date.now()-30*864e5)).n,pending:(await one("select count(*) n from bookings where status='pending'")).n,revenue:(await one('select coalesce(sum(total),0) n from orders')).n,byBranch:await all('select branch_id,sum(total) s,count(*) c from orders group by branch_id'),days:await all("select date(created/1000,'unixepoch') d,count(*) s from bookings where created>? group by d order by d",Date.now()-(+u.searchParams.get('r')||7)*864e5)})}
if(k=='GET /api/orders'){need('admin');return J(await all('select * from orders order by created desc limit 100'))}
if(k=='POST /api/img'){need('admin');return J({id:(await q('insert into images(mime,data) values(?,?)',B.mime,B.data).run()).meta.last_row_id})}
if(m=='GET'&&p.startsWith('/api/img/')){const x=await one('select * from images where id=?',p.slice(9));if(!x)return J({},404);return new Response(Uint8Array.from(atob(x.data),c=>c.charCodeAt(0)),{headers:{'content-type':x.mime,'cache-control':'public,max-age=31536000,immutable'}})}
return J({error:'nf'},404)}
