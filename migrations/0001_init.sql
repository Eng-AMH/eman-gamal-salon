-- 0001 base schema (idempotent: safe on a fresh DB and on a DB the worker already created at boot).
-- No data is dropped or rewritten here.
CREATE TABLE IF NOT EXISTS cfg(k text primary key,v text);
CREATE TABLE IF NOT EXISTS branches(id integer primary key autoincrement,name_ar text,name_en text,open_min int,close_min int,off_day int,map_url text,phone text,address text);
CREATE TABLE IF NOT EXISTS stations(id integer primary key autoincrement,branch_id int,code text,name_ar text,name_en text,seats int default 1,unique(branch_id,code));
CREATE TABLE IF NOT EXISTS services(id integer primary key autoincrement,cat text,station text,name_ar text,name_en text,price real,mins int,img text,active int default 1,stock int);
CREATE TABLE IF NOT EXISTS users(id integer primary key autoincrement,username text unique,hash text,salt text,name text,role text,branch_id int,active int default 1,sv int default 0);
CREATE TABLE IF NOT EXISTS bookings(id integer primary key autoincrement,branch_id int,service_id int,date text,time text,name text,phone text,status text default 'pending',created int,note text,station text,start_min int,end_min int,ref text,client_ref text,svc_ar text,svc_en text,price real,status_by int,status_at int);
CREATE TABLE IF NOT EXISTS orders(id integer primary key autoincrement,branch_id int,user_id int,items text,total real,method text,created int,client_ref text,receipt_no int,status text default 'paid',void_reason text,void_by int,void_at int,day text,discount real default 0,staff_id int);
CREATE TABLE IF NOT EXISTS shifts(id integer primary key autoincrement,user_id int,branch_id int,in_at int,out_at int,last_seen int);
CREATE TABLE IF NOT EXISTS images(id integer primary key autoincrement,mime text,data text);
CREATE TABLE IF NOT EXISTS counters(k text primary key,n int);
CREATE TABLE IF NOT EXISTS audit(id integer primary key autoincrement,at int,user_id int,action text,entity text,entity_id text,detail text);
CREATE TABLE IF NOT EXISTS rl(k text primary key,n int,exp int);
CREATE TABLE IF NOT EXISTS rl2(k text,w int,n int,primary key(k,w));
CREATE TABLE IF NOT EXISTS closures(branch_id int,date text,reason text,primary key(branch_id,date));
CREATE TABLE IF NOT EXISTS staff(id integer primary key autoincrement,name text,comm real default 0,active int default 1);
CREATE TABLE IF NOT EXISTS expenses(id integer primary key autoincrement,day text,branch_id int,amount real,note text,by int,created int);
CREATE INDEX IF NOT EXISTS ix_exp_day ON expenses(day);
CREATE TABLE IF NOT EXISTS cust(phone text primary key,note text,blocked int default 0,upd int);
-- default branches/stations only on an empty DB (same values the worker seeds)
INSERT INTO branches(name_ar,name_en) SELECT 'دمياط الجديدة','New Damietta' WHERE NOT EXISTS(SELECT 1 FROM branches);
INSERT INTO branches(name_ar,name_en) SELECT 'كفر سعد','Kafr Saad' WHERE (SELECT count(*) FROM branches)=1;
INSERT OR IGNORE INTO stations(branch_id,code,name_ar,name_en,seats)
SELECT b.id,s.c,s.a,s.e,CASE WHEN b.id=1 THEN s.x ELSE s.y END FROM branches b,
(SELECT 'hair' c,'الشعر والاستشوار' a,'Hair & Dryer' e,4 x,2 y UNION ALL SELECT 'nails','الأظافر','Nails',3,2 UNION ALL SELECT 'makeup','المكياج','Makeup',2,1 UNION ALL SELECT 'skin','البشرة','Skin',2,1 UNION ALL SELECT 'wax','إزالة الشعر','Waxing',2,1 UNION ALL SELECT 'spa','المساج','Massage',2,1) s
WHERE b.id IN(1,2) AND NOT EXISTS(SELECT 1 FROM stations);
