-- 0006 (v5.14) Eman Gamal price-list menu + stations + staff with what each one does.
-- RUN ONCE, AFTER the v5.14 code is deployed AND you opened the site/admin page once
-- (that first request adds the `staff.skills` column). Paste it in:
--   Cloudflare dashboard > Storage & databases > D1 > eman-gamal-salon-db > Console
-- or:  npx wrangler d1 execute eman-gamal-salon-db --remote --file migrations/0006_menu_and_staff_2026.sql
-- Safe to run again: new items already there are kept (their id stays), nothing is duplicated.

-- 1) ALL old services/products are deleted (anything that is not in the new list below).
--    Old bookings keep their service name and price (stored on the booking itself), so history stays readable.
DELETE FROM services WHERE name_en IS NULL OR name_en NOT IN ('Royal Moroccan Bath – 12 Stages','Moroccan & Turkish Bath','Moroccan Bath & Sweet Full Body','Classic Facial – 12 Stages','Advanced Facial – 17 Stages','Luxury Facial – 19 Stages','Pologen Oxygen Facial Machine','OxyGeneo & 9-Stage Facial','VIP Foot Pedicure','Soft Foot Pedicure – 9 Steps','Soft Hand Manicure','VIP Combo','Duo Friends VIP Pedicure','Fake Nails – Plain','Fake Nails – With Design');

-- 2) Stations (sections). Old ones (makeup, wax, spa...) removed; chairs = seats per branch. Change seats in Admin > Stations.
DELETE FROM stations WHERE code NOT IN ('bath','skin','pedi','nails','hair');
INSERT INTO stations(branch_id,code,name_ar,name_en,seats)
SELECT b.id, s.code, s.na, s.ne, CASE WHEN b.name_ar LIKE '%كفر%' OR b.name_en LIKE '%Kafr%' THEN s.k ELSE s.g END
FROM branches b,
 (SELECT 'bath' code,'الحمامات المغربية والتركية' na,'Moroccan & Turkish Baths' ne,1 g,1 k
  UNION ALL SELECT 'skin','البشرة والفيشيال','Skin Care & Facial',2,1
  UNION ALL SELECT 'pedi','الباديكير والمانيكير','Pedicure & Manicure',3,2
  UNION ALL SELECT 'nails','الأظافر الصناعية','Fake Nails',2,1
  UNION ALL SELECT 'hair','الاستشوار والمكواة','Blow-dry & Iron',2,1) s
WHERE 1
ON CONFLICT(branch_id,code) DO UPDATE SET name_ar=excluded.name_ar,name_en=excluded.name_en,seats=excluded.seats;

-- 3) The new menu (prices = the discounted price on the brochure). mins = session length, staff_need = how many experts work at once.
INSERT INTO services(cat,station,name_ar,name_en,price,mins,img,active,staff_need)
SELECT column1,column2,column3,column4,column5,column6,column7,column8,column9 FROM (VALUES
 ('spa','bath','الحمام المغربي الملكي – 12 مرحلة','Royal Moroccan Bath – 12 Stages',1500,90,'/img/spa.jpg',1,1),
 ('spa','bath','الحمام المغربي والتركي الفاخر','Moroccan & Turkish Bath',2000,120,'/img/spa.jpg',1,1),
 ('spa','bath','الحمام المغربي 12 مرحلة مع سويت كامل','Moroccan Bath & Sweet Full Body',2000,150,'/img/spa.jpg',1,1),
 ('skin','skin','جلسة تنظيف البشرة الكلاسيكية – 12 مرحلة','Classic Facial – 12 Stages',500,60,'/img/skin.jpg',1,1),
 ('skin','skin','جلسة تنظيف البشرة المتقدمة – 17 مرحلة','Advanced Facial – 17 Stages',800,75,'/img/skin.jpg',1,1),
 ('skin','skin','جلسة تنظيف البشرة الفاخرة والشاملة – 19 مرحلة','Luxury Facial – 19 Stages',1000,90,'/img/skin.jpg',1,1),
 ('skin','skin','جلسة جهاز تنظيف البشرة المخصص (Pologen)','Pologen Oxygen Facial Machine',500,45,'/img/skin.jpg',1,1),
 ('skin','skin','جلسة أكسوجينيو مع فيشيال 9 مراحل','OxyGeneo & 9-Stage Facial',1500,90,'/img/skin.jpg',1,1),
 ('nails','pedi','باديكير VIP للقدم','VIP Foot Pedicure',500,60,'/img/nails.jpg',1,1),
 ('nails','pedi','باديكير سوفت للقدم – 9 خطوات','Soft Foot Pedicure – 9 Steps',350,45,'/img/nails.jpg',1,1),
 ('nails','pedi','مانيكير اليد السوفت','Soft Hand Manicure',250,30,'/img/nails.jpg',1,1),
 ('nails','pedi','عرض الباديكير الشامل (VIP Combo)','VIP Combo',700,120,'/img/nails.jpg',1,1),
 ('nails','pedi','عرض الصحاب – باديكير VIP لشخصين','Duo Friends VIP Pedicure',750,60,'/img/nails.jpg',1,2),
 ('nails','nails','فيك نيلز ساده (بدون رسم أو تصميم)','Fake Nails – Plain',300,90,'/img/nails.jpg',1,1),
 ('nails','nails','فيك نيلز بالديزاين (مع الرسومات والتصميمات)','Fake Nails – With Design',500,120,'/img/nails.jpg',1,1))
WHERE column4 NOT IN (SELECT name_en FROM services WHERE name_en IS NOT NULL);

-- 4) Staff and what each one does (skills = section codes). "general" = every section except the Moroccan bath.
--    Cashier (عبير) and reception (دينا) are NOT staff: they are cashier users (Admin > Settings > users).
--    Someone already in the list with the same name + branch is updated, not duplicated.
-- New Damietta (الجديدة): رحمة، جنى = pedicure | هاجر، سارة، رواء = general | جهاد = blow-dry & iron | مريم = massage/Moroccan bath/suite
-- Kafr Saad: سماح، خلود = general
INSERT INTO staff(name,active,branch_id,skills) SELECT 'رحمة',1,(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1),'pedi' WHERE (SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1) IS NOT NULL AND NOT EXISTS(SELECT 1 FROM staff WHERE name='رحمة' AND branch_id=(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1));
UPDATE staff SET active=1,skills='pedi' WHERE name='رحمة' AND branch_id=(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1);
INSERT INTO staff(name,active,branch_id,skills) SELECT 'جنى',1,(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1),'pedi' WHERE (SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1) IS NOT NULL AND NOT EXISTS(SELECT 1 FROM staff WHERE name='جنى' AND branch_id=(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1));
UPDATE staff SET active=1,skills='pedi' WHERE name='جنى' AND branch_id=(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1);
INSERT INTO staff(name,active,branch_id,skills) SELECT 'هاجر',1,(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1),'skin,pedi,nails,hair' WHERE (SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1) IS NOT NULL AND NOT EXISTS(SELECT 1 FROM staff WHERE name='هاجر' AND branch_id=(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1));
UPDATE staff SET active=1,skills='skin,pedi,nails,hair' WHERE name='هاجر' AND branch_id=(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1);
INSERT INTO staff(name,active,branch_id,skills) SELECT 'سارة',1,(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1),'skin,pedi,nails,hair' WHERE (SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1) IS NOT NULL AND NOT EXISTS(SELECT 1 FROM staff WHERE name='سارة' AND branch_id=(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1));
UPDATE staff SET active=1,skills='skin,pedi,nails,hair' WHERE name='سارة' AND branch_id=(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1);
INSERT INTO staff(name,active,branch_id,skills) SELECT 'رواء',1,(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1),'skin,pedi,nails,hair' WHERE (SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1) IS NOT NULL AND NOT EXISTS(SELECT 1 FROM staff WHERE name='رواء' AND branch_id=(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1));
UPDATE staff SET active=1,skills='skin,pedi,nails,hair' WHERE name='رواء' AND branch_id=(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1);
INSERT INTO staff(name,active,branch_id,skills) SELECT 'جهاد',1,(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1),'hair' WHERE (SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1) IS NOT NULL AND NOT EXISTS(SELECT 1 FROM staff WHERE name='جهاد' AND branch_id=(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1));
UPDATE staff SET active=1,skills='hair' WHERE name='جهاد' AND branch_id=(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1);
INSERT INTO staff(name,active,branch_id,skills) SELECT 'مريم',1,(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1),'bath' WHERE (SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1) IS NOT NULL AND NOT EXISTS(SELECT 1 FROM staff WHERE name='مريم' AND branch_id=(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1));
UPDATE staff SET active=1,skills='bath' WHERE name='مريم' AND branch_id=(SELECT id FROM branches WHERE name_ar NOT LIKE '%كفر%' ORDER BY id LIMIT 1);
INSERT INTO staff(name,active,branch_id,skills) SELECT 'سماح',1,(SELECT id FROM branches WHERE name_ar LIKE '%كفر%' ORDER BY id LIMIT 1),'skin,pedi,nails,hair' WHERE (SELECT id FROM branches WHERE name_ar LIKE '%كفر%' ORDER BY id LIMIT 1) IS NOT NULL AND NOT EXISTS(SELECT 1 FROM staff WHERE name='سماح' AND branch_id=(SELECT id FROM branches WHERE name_ar LIKE '%كفر%' ORDER BY id LIMIT 1));
UPDATE staff SET active=1,skills='skin,pedi,nails,hair' WHERE name='سماح' AND branch_id=(SELECT id FROM branches WHERE name_ar LIKE '%كفر%' ORDER BY id LIMIT 1);
INSERT INTO staff(name,active,branch_id,skills) SELECT 'خلود',1,(SELECT id FROM branches WHERE name_ar LIKE '%كفر%' ORDER BY id LIMIT 1),'skin,pedi,nails,hair' WHERE (SELECT id FROM branches WHERE name_ar LIKE '%كفر%' ORDER BY id LIMIT 1) IS NOT NULL AND NOT EXISTS(SELECT 1 FROM staff WHERE name='خلود' AND branch_id=(SELECT id FROM branches WHERE name_ar LIKE '%كفر%' ORDER BY id LIMIT 1));
UPDATE staff SET active=1,skills='skin,pedi,nails,hair' WHERE name='خلود' AND branch_id=(SELECT id FROM branches WHERE name_ar LIKE '%كفر%' ORDER BY id LIMIT 1);
